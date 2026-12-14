-- Gestion > EXTRA VÉHICULE : la partie serveur des points « extra véhicule » (tuning gratuit temporaire par métier).
--
-- Le menu (client/staff/menu/vehicle_tuning_builder.lua) et les points en jeu (client/vehicleTuningBuilder/) existaient,
-- mais personne ne répondait côté serveur : « créer / modifier le point » ne sauvegardait rien, et « Liste des points »
-- attendait une réponse qui ne venait jamais (chargement très long puis « aucun point »).
--
-- Un point : { id, label, coords = {x,y,z}, jobRequired, gradeMin, floatingZ }. Chaque joueur ne reçoit que les points
-- de son métier ; la vérification du grade se fait à l'ouverture du menu, côté client.

local BUILDER_PERMS = { "vehicle_tuning_builder", "dev" }
local MAX_LABEL = 100
local SUBTITLE = "Extra véhicule"

local TABLE_SQL = [[
    CREATE TABLE IF NOT EXISTS `vehicle_tuning_points` (
        `id` INT(11) NOT NULL AUTO_INCREMENT,
        `label` VARCHAR(100) NOT NULL,
        `coords` LONGTEXT NOT NULL,
        `job` VARCHAR(64) NOT NULL,
        `grade_min` INT(11) NOT NULL DEFAULT 0,
        `floating_z` FLOAT NOT NULL DEFAULT 0.5,
        `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`)
    )
]]

local points = {}   -- [id] = point
local loaded = false

local function allowed(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    for i = 1, #BUILDER_PERMS do
        if xPlayer.hasPermission(BUILDER_PERMS[i]) then return xPlayer end
    end
    return nil
end

local function tell(source, ok, message)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not xPlayer.showNotification then return end
    xPlayer.showNotification({ type = "STAFF", variant = ok and "SUCCESS" or "ERROR", subtitle = SUBTITLE, message = message })
end

local function cleanText(value, max)
    if type(value) ~= "string" then return nil end
    value = value:gsub("%c", " "):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")
    if value == "" then return nil end
    local length = utf8.len(value)
    if length and length > max then value = value:sub(1, utf8.offset(value, max + 1) - 1) end
    return value
end

--- Un champ d'une position reçue en table ou en vecteur (un vecteur refuse les champs qu'il n'a pas).
local function field(value, key)
    local ok, result = pcall(function() return value[key] end)
    if ok then return result end
    return nil
end

local function cleanCoords(value)
    local kind = type(value)
    if kind ~= "table" and kind ~= "vector3" and kind ~= "vector4" then return nil end
    local x, y, z = tonumber(field(value, "x")), tonumber(field(value, "y")), tonumber(field(value, "z"))
    if not (x and y and z) then return nil end
    for _, n in ipairs({ x, y, z }) do
        if n ~= n or math.abs(n) > 20000 then return nil end
    end
    return { x = x + 0.0, y = y + 0.0, z = z + 0.0 }
end

local function jobExists(name)
    if VFW.Jobs and VFW.Jobs[name] then return true end
    local ok, row = pcall(MySQL.scalar.await, "SELECT 1 FROM `jobs` WHERE `name` = ? LIMIT 1", { name })
    return ok and row ~= nil
end

--- Valide ce qu'envoie le menu. Renvoie le point propre, ou nil + la raison à afficher.
local function cleanPoint(data)
    if type(data) ~= "table" then return nil, "données invalides" end
    local label = cleanText(data.label, MAX_LABEL)
    if not label then return nil, "nom manquant" end
    local coords = cleanCoords(data.coords)
    if not coords then return nil, "position manquante" end
    local job = cleanText(data.jobRequired, 64)
    if not job then return nil, "métier manquant" end
    if not jobExists(job) then return nil, ("le métier « %s » n'existe pas"):format(job) end
    local grade = math.floor(tonumber(data.gradeMin) or 0)
    if grade < 0 then grade = 0 end
    if grade > 100 then grade = 100 end
    local floatingZ = tonumber(data.floatingZ) or 0.5
    if floatingZ ~= floatingZ or floatingZ < -5.0 or floatingZ > 5.0 then floatingZ = 0.5 end
    return { label = label, coords = coords, jobRequired = job, gradeMin = grade, floatingZ = floatingZ + 0.0 }
end

local function sortedList(filterJob)
    local list = {}
    for _, point in pairs(points) do
        if not filterJob or point.jobRequired == filterJob then list[#list + 1] = point end
    end
    table.sort(list, function(a, b) return a.id < b.id end)
    return list
end

local function jobOf(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    return xPlayer and type(xPlayer.job) == "table" and xPlayer.job.name or nil
end

local function sendInit(source)
    local job = jobOf(source)
    TriggerClientEvent("vehicleTuningBuilder:client:init", source, job and sortedList(job) or {})
end

local function loadAll()
    local ok, rows = pcall(MySQL.query.await, "SELECT * FROM `vehicle_tuning_points`")
    if not ok then
        console.error("[extra véhicule] lecture impossible : " .. tostring(rows))
        return
    end
    local out = {}
    for _, row in ipairs(rows or {}) do
        local decoded = row.coords and json.decode(row.coords)
        local coords = cleanCoords(decoded)
        local id = tonumber(row.id)
        if id and coords then
            out[id] = {
                id = id,
                label = row.label,
                coords = coords,
                jobRequired = row.job,
                gradeMin = tonumber(row.grade_min) or 0,
                floatingZ = tonumber(row.floating_z) or 0.5,
            }
        end
    end
    points = out
    loaded = true
end

RegisterServerCallback("vehicleTuningBuilder:getAllPoints", function(source)
    if not allowed(source) then return {} end
    return sortedList()
end)

RegisterNetEvent("vehicleTuningBuilder:server:create", function(data)
    local source = source
    if not allowed(source) then
        tell(source, false, "Vous n'avez pas le droit « Builder Extra Véhicule ». Rien n'a été enregistré.")
        return
    end
    local point, why = cleanPoint(data)
    if not point then
        tell(source, false, "Point non créé : " .. why .. ".")
        return
    end

    local ok, id = pcall(MySQL.insert.await,
        "INSERT INTO `vehicle_tuning_points` (`label`, `coords`, `job`, `grade_min`, `floating_z`) VALUES (?, ?, ?, ?, ?)",
        { point.label, json.encode(point.coords), point.jobRequired, point.gradeMin, point.floatingZ })
    if not ok or not id then
        console.error("[extra véhicule] création impossible : " .. tostring(id))
        tell(source, false, "Point non créé : erreur de base de données (voir la console serveur).")
        return
    end

    point.id = tonumber(id)
    points[point.id] = point
    TriggerClientEvent("vehicleTuningBuilder:client:syncPoint", -1, point, "add")
    tell(source, true, ("Point « %s » créé."):format(point.label))
end)

RegisterNetEvent("vehicleTuningBuilder:server:update", function(data)
    local source = source
    if not allowed(source) then
        tell(source, false, "Vous n'avez pas le droit « Builder Extra Véhicule ». Rien n'a été enregistré.")
        return
    end
    local id = type(data) == "table" and tonumber(data.id)
    local previous = id and points[id]
    if not previous then
        tell(source, false, "Ce point n'existe plus.")
        return
    end
    local point, why = cleanPoint(data)
    if not point then
        tell(source, false, "Point non modifié : " .. why .. ".")
        return
    end

    local ok, err = pcall(MySQL.update.await,
        "UPDATE `vehicle_tuning_points` SET `label` = ?, `coords` = ?, `job` = ?, `grade_min` = ?, `floating_z` = ? WHERE `id` = ?",
        { point.label, json.encode(point.coords), point.jobRequired, point.gradeMin, point.floatingZ, id })
    if not ok then
        console.error("[extra véhicule] modification impossible : " .. tostring(err))
        tell(source, false, "Point non modifié : erreur de base de données (voir la console serveur).")
        return
    end

    point.id = id
    points[id] = point
    -- Le métier a pu changer : on retire partout, puis chaque client ne garde que si c'est son métier.
    TriggerClientEvent("vehicleTuningBuilder:client:removePoint", -1, id)
    TriggerClientEvent("vehicleTuningBuilder:client:syncPoint", -1, point, "update")
    tell(source, true, ("Point « %s » modifié."):format(point.label))
end)

RegisterNetEvent("vehicleTuningBuilder:server:delete", function(pointId)
    local source = source
    if not allowed(source) then
        tell(source, false, "Vous n'avez pas le droit « Builder Extra Véhicule ».")
        return
    end
    local id = tonumber(pointId)
    if not id or not points[id] then
        tell(source, false, "Ce point n'existe plus.")
        return
    end

    local ok, err = pcall(MySQL.update.await, "DELETE FROM `vehicle_tuning_points` WHERE `id` = ?", { id })
    if not ok then
        console.error("[extra véhicule] suppression impossible : " .. tostring(err))
        tell(source, false, "Point non supprimé : erreur de base de données (voir la console serveur).")
        return
    end

    local label = points[id].label
    points[id] = nil
    TriggerClientEvent("vehicleTuningBuilder:client:removePoint", -1, id)
    tell(source, true, ("Point « %s » supprimé."):format(label))
end)

CreateThread(function()
    while not VFW.Ready do Wait(250) end

    local ok, err = pcall(MySQL.query.await, TABLE_SQL)
    if not ok then console.error("[extra véhicule] table impossible à créer : " .. tostring(err)) end

    loadAll()

    for _, playerId in ipairs(GetPlayers()) do
        sendInit(tonumber(playerId))
    end
end)

AddEventHandler("vfw:playerLoaded", function(source)
    if not loaded then return end
    sendInit(source)
end)

-- Changement de métier : le joueur ne doit voir que les points de son nouveau métier.
AddEventHandler("vfw:setJob", function(source)
    if not loaded then return end
    local job = jobOf(source)
    TriggerClientEvent("vehicleTuningBuilder:client:resync", source, job and sortedList(job) or {})
end)
