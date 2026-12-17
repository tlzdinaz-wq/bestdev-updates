-- ============================================================
-- Points du permis de conduire (inspiré du permis à points français)
-- ============================================================
-- Un seul capital de points par personnage, partagé par toutes ses catégories (A, B, C).
--   • permis probatoire : 6 points le jour de l'obtention, 8 au bout d'une semaine, 12 au bout de deux ;
--   • la police (en service, à côté de la personne) retire des points lors d'un contrôle, selon l'infraction ;
--   • à 0 point, le permis est annulé : toutes les catégories et les codes réussis sont retirés, il faut tout repasser.
-- Le solde se calcule à la volée : capital de la période (6 / 8 / 12) moins les points retirés.
-- Les joueurs qui avaient déjà un permis avant ce système démarrent à la date de leur premier permis
-- (donc à 12 points si elle date de plus de deux semaines).

VFW.LicensePoints = VFW.LicensePoints or {}
local LP = VFW.LicensePoints

local DAY <const> = 86400

-- Capital selon l'ancienneté du permis. Modifiable par Config.DVM.Points = { start = 6, steps = { { days = 7, points = 8 }, ... } }
local DEFAULT_START <const> = 6
local DEFAULT_STEPS <const> = {
    { days = 7, points = 8 },
    { days = 14, points = 12 },
}

local DVM_LICENSE_NAMES <const> = { car = "Permis Voiture", motorcycle = "Permis Moto", truck = "Permis Poids Lourd" }
-- anciens noms de licence (menu d'administration, ancien système) liés aux catégories de l'auto-école
local LEGACY_LICENSES <const> = { "driver", "moto", "camion", "dmvschool" }

LP.Infractions = {
    { id = "speed_20",  label = "Excès de vitesse de moins de 20 km/h", points = 1 },
    { id = "speed_30",  label = "Excès de vitesse de 20 à 30 km/h", points = 2 },
    { id = "speed_40",  label = "Excès de vitesse de 30 à 40 km/h", points = 3 },
    { id = "speed_50",  label = "Excès de vitesse de 40 à 50 km/h", points = 4 },
    { id = "speed_max", label = "Excès de vitesse de 50 km/h ou plus", points = 6 },
    { id = "red_light", label = "Feu rouge grillé", points = 4 },
    { id = "stop",      label = "Stop non respecté", points = 4 },
    { id = "priority",  label = "Refus de priorité", points = 4 },
    { id = "wrong_way", label = "Circulation à contresens", points = 4 },
    { id = "overtake",  label = "Dépassement dangereux", points = 3 },
    { id = "phone",     label = "Téléphone tenu en main au volant", points = 3 },
    { id = "belt",      label = "Défaut de ceinture ou de casque", points = 3 },
    { id = "alcohol",   label = "Conduite sous l'emprise de l'alcool", points = 6 },
    { id = "drugs",     label = "Conduite après usage de stupéfiants", points = 6 },
    { id = "hit_run",   label = "Délit de fuite", points = 6 },
    { id = "refusal",   label = "Refus d'obtempérer", points = 6 },
}
local INFRACTION_BY_ID = {}
for i = 1, #LP.Infractions do INFRACTION_BY_ID[LP.Infractions[i].id] = LP.Infractions[i] end

local MAX_CUSTOM_POINTS <const> = 6
local MAX_REASON <const> = 120

local TABLES_SQL <const> = {
    [[
    CREATE TABLE IF NOT EXISTS `dvm_license_points` (
        `identifier` VARCHAR(64) NOT NULL,
        `probation_start` DATETIME NOT NULL,
        `points_lost` INT NOT NULL DEFAULT 0,
        `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (`identifier`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ]],
    [[
    CREATE TABLE IF NOT EXISTS `dvm_points_history` (
        `id` INT NOT NULL AUTO_INCREMENT,
        `identifier` VARCHAR(64) NOT NULL,
        `points` INT NOT NULL,
        `reason` VARCHAR(120) NOT NULL,
        `officer` VARCHAR(80) DEFAULT NULL,
        `officer_job` VARCHAR(60) DEFAULT NULL,
        `cancelled` TINYINT(1) NOT NULL DEFAULT 0,
        `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`),
        KEY `idx_dvm_points_history_identifier` (`identifier`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    ]],
}

local ready = false
CreateThread(function()
    while not VFW.Ready do Wait(250) end
    for i = 1, #TABLES_SQL do
        local ok, err = pcall(MySQL.query.await, TABLES_SQL[i])
        if not ok then
            console.error("[permis] table des points impossible à créer : " .. tostring(err))
            return
        end
    end
    ready = true
end)

local function waitReady()
    local tries = 0
    while not ready and tries < 40 do Wait(250); tries = tries + 1 end
    return ready
end

-- ── barème ───────────────────────────────────────────────────────────────

local function scale()
    local cfg = type(Config) == "table" and type(Config.DVM) == "table" and Config.DVM.Points or nil
    local start = tonumber(cfg and cfg.start) or DEFAULT_START
    local steps = DEFAULT_STEPS
    if cfg and type(cfg.steps) == "table" and #cfg.steps > 0 then
        steps = {}
        for i = 1, #cfg.steps do
            local s = cfg.steps[i]
            if type(s) == "table" and tonumber(s.days) and tonumber(s.points) then
                steps[#steps + 1] = { days = tonumber(s.days), points = tonumber(s.points) }
            end
        end
        table.sort(steps, function(a, b) return a.days < b.days end)
    end
    return start, steps
end

--- Capital, prochain palier et date du prochain palier pour une ancienneté donnée (en secondes).
local function capitalFor(elapsed, startTs)
    local start, steps = scale()
    local cap, nextStep = start, nil
    for i = 1, #steps do
        if elapsed >= steps[i].days * DAY then
            cap = steps[i].points
        elseif not nextStep then
            nextStep = steps[i]
        end
    end
    local full = steps[#steps] and steps[#steps].points or start
    return cap, full, nextStep and nextStep.points or nil, nextStep and (startTs + nextStep.days * DAY) or nil
end

-- ── lecture ──────────────────────────────────────────────────────────────

--- Solde de points d'un personnage. nil s'il n'a aucun permis de conduire.
--- { points, capital, max, lost, probation, nextPoints, nextAt (timestamp s), startedAt (timestamp s) }
function LP.Get(identifier)
    if type(identifier) ~= "string" or identifier == "" then return nil end
    if not waitReady() then return nil end

    local count = tonumber(MiscB.Scalar("SELECT COUNT(*) FROM `dvm_licenses` WHERE `identifier` = ?", { identifier }, 0)) or 0
    if count <= 0 then
        -- plus aucun permis (annulé, retiré par le staff) : le prochain permis repartira de zéro
        MiscB.Update("DELETE FROM `dvm_license_points` WHERE `identifier` = ?", { identifier })
        return nil
    end

    -- première lecture : la période probatoire commence au premier permis obtenu
    MiscB.Update([[
        INSERT IGNORE INTO `dvm_license_points` (`identifier`, `probation_start`, `points_lost`)
        SELECT ?, COALESCE(MIN(`obtained_at`), NOW()), 0 FROM `dvm_licenses` WHERE `identifier` = ?
    ]], { identifier, identifier })

    local row = MiscB.Single([[
        SELECT `points_lost`, UNIX_TIMESTAMP(`probation_start`) AS `start_ts`, UNIX_TIMESTAMP() AS `now_ts`
        FROM `dvm_license_points` WHERE `identifier` = ?
    ]], { identifier })
    if not row then return nil end

    local startTs = tonumber(row.start_ts) or os.time()
    local nowTs = tonumber(row.now_ts) or os.time()
    local lost = math.max(0, tonumber(row.points_lost) or 0)
    local cap, full, nextPoints, nextAt = capitalFor(math.max(0, nowTs - startTs), startTs)

    return {
        points = math.max(0, cap - lost),
        capital = cap,
        max = full,
        lost = lost,
        probation = cap < full,
        nextPoints = nextPoints and math.max(0, nextPoints - lost) or nil,
        nextAt = nextAt,
        startedAt = startTs,
        now = nowTs,
    }
end

--- Texte court pour la carte : « 8 / 12 » ou « 8 / 12 (probatoire) ».
function LP.Label(identifier)
    local p = LP.Get(identifier)
    if not p then return nil end
    return ("%d / %d%s"):format(p.points, p.max, p.probation and " (probatoire)" or "")
end

function LP.History(identifier, limit)
    if not waitReady() then return {} end
    local rows = MiscB.Query(([[
        SELECT `points`, `reason`, `officer`, `cancelled`, UNIX_TIMESTAMP(`created_at`) AS `at`
        FROM `dvm_points_history` WHERE `identifier` = ? ORDER BY `id` DESC LIMIT %d
    ]]):format(math.floor(tonumber(limit) or 20)), { identifier })
    for i = 1, #rows do rows[i].cancelled = VFW.DB.IsSet(rows[i].cancelled) end
    return rows
end

-- ── annulation à 0 point ─────────────────────────────────────────────────

local function cancelLicense(xTarget)
    local identifier = xTarget.identifier
    local types = MiscB.Query("SELECT `license_type` FROM `dvm_licenses` WHERE `identifier` = ?", { identifier })

    MiscB.Update("DELETE FROM `dvm_licenses` WHERE `identifier` = ?", { identifier })
    MiscB.Update("DELETE FROM `dvm_code_passed` WHERE `identifier` = ?", { identifier })
    MiscB.Update("DELETE FROM `dvm_license_points` WHERE `identifier` = ?", { identifier })

    if xTarget.removeLicense then
        for i = 1, #types do pcall(xTarget.removeLicense, "dvm_" .. tostring(types[i].license_type)) end
    end
    -- anciennes licences « driver / moto / camion » (menu d'administration) : retirées aussi
    if type(Misc30) == "table" and Misc30.RevokeLicense then
        for i = 1, #LEGACY_LICENSES do
            local name = LEGACY_LICENSES[i]
            if xTarget.getLicense and xTarget.getLicense(name) ~= nil then pcall(Misc30.RevokeLicense, xTarget, name) end
        end
    end
    if xTarget.triggerEvent then xTarget.triggerEvent("vfw:license:load") end
end

--- Retire des points. Renvoie { ok, points, max, cancelled } ou { ok = false, message }.
function LP.Remove(xTarget, amount, reason, xOfficer)
    if not xTarget then return { ok = false, message = "Personne introuvable." } end
    amount = math.floor(tonumber(amount) or 0)
    if amount < 1 then return { ok = false, message = "Nombre de points invalide." } end

    local before = LP.Get(xTarget.identifier)
    if not before then return { ok = false, message = "Cette personne n'a pas de permis de conduire." } end

    local removed = math.min(amount, before.points)
    local after = before.points - removed
    local cancelled = after <= 0

    MiscB.Update("UPDATE `dvm_license_points` SET `points_lost` = `points_lost` + ? WHERE `identifier` = ?",
        { removed, xTarget.identifier })
    MiscB.Insert([[
        INSERT INTO `dvm_points_history` (`identifier`, `points`, `reason`, `officer`, `officer_job`, `cancelled`)
        VALUES (?, ?, ?, ?, ?, ?)
    ]], {
        xTarget.identifier, removed, tostring(reason or "Infraction"):sub(1, MAX_REASON),
        xOfficer and MiscB.CharName(xOfficer) or nil,
        xOfficer and type(xOfficer.job) == "table" and (xOfficer.job.label or xOfficer.job.name) or nil,
        cancelled and 1 or 0,
    })

    if cancelled then cancelLicense(xTarget) end

    return { ok = true, removed = removed, points = math.max(0, after), max = before.max, cancelled = cancelled }
end

--- Fixe le solde (staff). Le capital de la période reste la limite haute.
function LP.Set(xTarget, points)
    local p = LP.Get(xTarget.identifier)
    if not p then return nil end
    local wanted = math.max(0, math.min(p.capital, math.floor(tonumber(points) or p.capital)))
    MiscB.Update("UPDATE `dvm_license_points` SET `points_lost` = ? WHERE `identifier` = ?",
        { p.capital - wanted, xTarget.identifier })
    return LP.Get(xTarget.identifier)
end

-- ── police : consulter puis retirer ──────────────────────────────────────

local function officerCheck(source, targetId)
    local xOfficer = VFW.GetPlayerFromId(source)
    if not xOfficer then return nil, nil, "Joueur introuvable." end
    if not MiscB.IsLawEnforcement(xOfficer) then return nil, nil, "Réservé aux forces de l'ordre." end
    if not MiscB.OnDuty(xOfficer) then return nil, nil, "Vous devez être en service." end

    local target = MiscB.ToInt(targetId, 1, 4096)
    if not target or target == source then return nil, nil, "Personne invalide." end
    local xTarget = VFW.GetPlayerFromId(target)
    if not xTarget then return nil, nil, "Personne introuvable." end
    if MiscB.Dist(MiscB.PlayerCoords(source), MiscB.PlayerCoords(target)) > 6.0 then
        return nil, nil, "La personne est trop loin."
    end
    return xOfficer, xTarget, nil
end

MiscB.Cb("dvm:points:inspect", function(source, targetId)
    local _, xTarget, err = officerCheck(source, targetId)
    if err then return { ok = false, message = err } end

    local p = LP.Get(xTarget.identifier)
    if not p then return { ok = true, hasLicense = false, name = MiscB.CharName(xTarget) } end

    local types = MiscB.Query("SELECT `license_type` FROM `dvm_licenses` WHERE `identifier` = ? ORDER BY `id`", { xTarget.identifier })
    local labels = {}
    for i = 1, #types do labels[#labels + 1] = DVM_LICENSE_NAMES[types[i].license_type] or types[i].license_type end

    return {
        ok = true,
        hasLicense = true,
        name = MiscB.CharName(xTarget),
        points = p.points,
        max = p.max,
        probation = p.probation,
        licenses = labels,
        infractions = LP.Infractions,
    }
end)

MiscB.Cb("dvm:points:remove", function(source, targetId, infractionId, customPoints, customReason)
    if not MiscB.Rate(source, "dvm:points:remove", 2000) then return { ok = false, message = "Patientez un instant." } end
    local xOfficer, xTarget, err = officerCheck(source, targetId)
    if err then return { ok = false, message = err } end

    local amount, reason
    local inf = type(infractionId) == "string" and INFRACTION_BY_ID[infractionId] or nil
    if inf then
        amount, reason = inf.points, inf.label
    else
        amount = MiscB.ToInt(customPoints, 1, MAX_CUSTOM_POINTS)
        reason = MiscB.Str(customReason, MAX_REASON)
        if reason then reason = reason:gsub("%c", ""):gsub("^%s+", ""):gsub("%s+$", "") end
        if not amount then return { ok = false, message = ("Nombre de points entre 1 et %d."):format(MAX_CUSTOM_POINTS) } end
        if not reason or reason == "" then return { ok = false, message = "Indiquez le motif de l'infraction." } end
    end

    local res = LP.Remove(xTarget, amount, reason, xOfficer)
    if not res.ok then return res end

    local plural = res.removed > 1 and "s" or ""
    if res.cancelled then
        VFW.ShowNotification(xTarget.source, {
            type = "ROUGE",
            content = ("Retrait de %d point%s : %s. Votre solde est nul : votre permis de conduire est annulé. Vous devez repasser le code et la conduite à l'auto-école.")
                :format(res.removed, plural, reason),
        })
    else
        VFW.ShowNotification(xTarget.source, {
            type = "ORANGE",
            content = ("Retrait de %d point%s sur votre permis : %s. Il vous reste %d point%s sur %d.")
                :format(res.removed, plural, reason, res.points, res.points > 1 and "s" or "", res.max),
        })
    end

    res.name = MiscB.CharName(xTarget)
    res.reason = reason
    return res
end)

-- ── joueur : son solde (carte, tablette de l'auto-école) ─────────────────

MiscB.Cb("dvm:points:get", function(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    local p = LP.Get(xPlayer.identifier)
    if not p then return nil end
    p.label = ("%d / %d%s"):format(p.points, p.max, p.probation and " (probatoire)" or "")
    return p
end)

-- ── staff : /pointspermis [id] [points] ──────────────────────────────────

VFW.RegisterCommand("pointspermis", "gestion", function(source, _, args)
    local function reply(ntype, msg)
        if source and source > 0 then MiscB.Notify(source, msg, ntype) else print(msg) end
    end
    local targetId = MiscB.ToInt(args[1], 1, 4096)
    local xTarget = targetId and VFW.GetPlayerFromId(targetId) or nil
    if not xTarget then return reply("ROUGE", "Usage : /pointspermis [id] [points]") end

    if args[2] == nil then
        local p = LP.Get(xTarget.identifier)
        if not p then return reply("ORANGE", "Cette personne n'a pas de permis de conduire.") end
        return reply("VERT", ("%s : %d / %d points%s."):format(MiscB.CharName(xTarget), p.points, p.max, p.probation and " (probatoire)" or ""))
    end

    local p = LP.Set(xTarget, args[2])
    if not p then return reply("ORANGE", "Cette personne n'a pas de permis de conduire.") end
    if p.points <= 0 then
        cancelLicense(xTarget)
        return reply("ORANGE", ("%s : solde à 0, permis annulé."):format(MiscB.CharName(xTarget)))
    end
    reply("VERT", ("%s : solde fixé à %d / %d points."):format(MiscB.CharName(xTarget), p.points, p.max))
end, {
    help = "Voir ou fixer les points du permis d'un joueur",
    params = {
        { name = "id", help = "ID du joueur" },
        { name = "points", help = "Nouveau solde (vide = afficher)" },
    },
    allowConsole = true,
})
