-- Fourrière : conditions de sortie posées par la police au moment de la mise en fourrière.
--
--   * aucune condition        -> le propriétaire peut récupérer le véhicule tout de suite (comportement habituel) ;
--   * « à partir du … »       -> sortie refusée jusqu'à la date choisie (heure réelle, os.time) ;
--   * « saisi par l'État »    -> sortie refusée tant que la saisie n'est pas levée (staff qui sort le véhicule).
--
-- Une condition n'est valable que pour la mise en fourrière qui l'a posée : toute autre mise en fourrière (mécano,
-- staff, /dv) et toute sortie l'effacent (VFW.PoundHolds.Clear). Les conditions vivent dans leur propre table.

VFW.PoundHolds = VFW.PoundHolds or {}
local Holds = VFW.PoundHolds

local MAX_DAYS = 60
local MAX_REASON = 200

local TABLE_SQL = [[
    CREATE TABLE IF NOT EXISTS `vehicle_pound_holds` (
        `plate` VARCHAR(16) NOT NULL,
        `release_at` BIGINT NULL DEFAULT NULL,
        `seized` TINYINT(1) NOT NULL DEFAULT 0,
        `reason` VARCHAR(200) NULL DEFAULT NULL,
        `officer` VARCHAR(100) NULL DEFAULT NULL,
        `job_label` VARCHAR(64) NULL DEFAULT NULL,
        `created_at` BIGINT NOT NULL,
        PRIMARY KEY (`plate`)
    )
]]

local cache = {}      -- [plate] = hold | false (lu et absent)
local ready = false

local function normalize(plate)
    if type(plate) ~= "string" then return nil end
    if VFW.Vehicles and VFW.Vehicles.NormalizePlate then
        local n = VFW.Vehicles.NormalizePlate(plate)
        if n then return n end
    end
    local trimmed = plate:gsub("^%s+", ""):gsub("%s+$", "")
    if trimmed == "" then return nil end
    return trimmed:upper():sub(1, 16)
end

local function cleanReason(value)
    if type(value) ~= "string" then return nil end
    value = value:gsub("%c", " "):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")
    if value == "" then return nil end
    local length = utf8.len(value)
    if length and length > MAX_REASON then value = value:sub(1, utf8.offset(value, MAX_REASON + 1) - 1) end
    return value
end

CreateThread(function()
    while not VFW.Ready do Wait(250) end
    local ok, err = pcall(MySQL.query.await, TABLE_SQL)
    if not ok then console.error("[fourrière] table des saisies impossible à créer : " .. tostring(err)) end
    ready = true
end)

--- La condition de sortie d'un véhicule, ou nil. Une date dépassée est effacée au passage.
function Holds.Get(plate)
    local key = normalize(plate)
    if not key then return nil end

    local hold = cache[key]
    if hold == nil then
        local ok, row = pcall(MySQL.single.await, "SELECT * FROM `vehicle_pound_holds` WHERE `plate` = ? LIMIT 1", { key })
        if ok and row then
            hold = {
                plate = key,
                releaseAt = tonumber(row.release_at),
                seized = VFW.DB and VFW.DB.IsSet and VFW.DB.IsSet(row.seized) or (row.seized == true or tonumber(row.seized) == 1),
                reason = row.reason,
                officer = row.officer,
                jobLabel = row.job_label,
                createdAt = tonumber(row.created_at),
            }
        else
            hold = false
        end
        cache[key] = hold
    end

    if not hold then return nil end
    if not hold.seized and (not hold.releaseAt or hold.releaseAt <= os.time()) then
        Holds.Clear(key)
        return nil
    end
    return hold
end

--- Retire toute condition (sortie du véhicule, autre mise en fourrière, saisie levée).
function Holds.Clear(plate)
    local key = normalize(plate)
    if not key then return end
    cache[key] = false
    pcall(MySQL.update.await, "DELETE FROM `vehicle_pound_holds` WHERE `plate` = ?", { key })
end

--- Pose une condition. options = { mode = "now" | "until" | "seized", releaseAt = unix, reason }.
--- Renvoie la condition posée (nil pour « tout de suite »), ou false + la raison du refus.
function Holds.Set(plate, options, officerName, jobLabel)
    local key = normalize(plate)
    if not key then return false, "plaque invalide" end
    if type(options) ~= "table" then options = {} end

    local mode = options.mode
    if mode ~= "until" and mode ~= "seized" then
        Holds.Clear(key)
        return nil
    end

    local now = os.time()
    local releaseAt = nil
    if mode == "until" then
        releaseAt = math.floor(tonumber(options.releaseAt) or 0)
        if releaseAt <= now + 60 then return false, "la date choisie est déjà passée" end
        if releaseAt > now + MAX_DAYS * 86400 then return false, ("au plus %d jours"):format(MAX_DAYS) end
    end

    local hold = {
        plate = key,
        releaseAt = releaseAt,
        seized = mode == "seized",
        reason = cleanReason(options.reason),
        officer = cleanReason(officerName),
        jobLabel = cleanReason(jobLabel),
        createdAt = now,
    }

    local ok, err = pcall(MySQL.update.await, [[
        INSERT INTO `vehicle_pound_holds` (`plate`, `release_at`, `seized`, `reason`, `officer`, `job_label`, `created_at`)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE `release_at` = VALUES(`release_at`), `seized` = VALUES(`seized`), `reason` = VALUES(`reason`),
            `officer` = VALUES(`officer`), `job_label` = VALUES(`job_label`), `created_at` = VALUES(`created_at`)
    ]], { key, releaseAt, hold.seized and 1 or 0, hold.reason, hold.officer, hold.jobLabel, now })
    if not ok then
        console.error("[fourrière] saisie impossible à enregistrer : " .. tostring(err))
        return false, "erreur de base de données"
    end

    cache[key] = hold
    return hold
end

--- Date lisible (heure du serveur) pour les messages.
function Holds.FormatDate(ts)
    return os.date("%d/%m/%Y à %Hh%M", math.floor(tonumber(ts) or 0))
end

--- Peut-on sortir ce véhicule ? true, ou false + message pour le joueur.
function Holds.CanRelease(plate)
    local hold = Holds.Get(plate)
    if not hold then return true end
    if hold.seized then
        return false, "Ce véhicule a été saisi par l'État" .. (hold.reason and (" (" .. hold.reason .. ")") or "") .. ". Il ne peut pas être récupéré."
    end
    return false, ("Ce véhicule est retenu par la police jusqu'au %s."):format(Holds.FormatDate(hold.releaseAt))
end

--- Champs envoyés à la page de la fourrière.
function Holds.Payload(plate)
    local hold = Holds.Get(plate)
    if not hold then return nil end
    return {
        seized = hold.seized == true,
        releaseAt = hold.releaseAt,
        reason = hold.reason,
        officer = hold.officer,
        jobLabel = hold.jobLabel,
        now = os.time(),
    }
end

function Holds.IsReady() return ready end
