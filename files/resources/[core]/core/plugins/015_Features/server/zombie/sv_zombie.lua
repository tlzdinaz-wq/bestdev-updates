-- Zones zombie : CRUD staff + ownership de spawn + loot.
-- Sans ce fichier, le client attend 15s sur zombie:getZones / createZone / etc.
-- (callback inexistant) → tablette Gestion très lente + crash VUI_CurrentMenu.

local TABLE_SQL = [[
    CREATE TABLE IF NOT EXISTS `zombie_zones` (
        `id` INT(11) NOT NULL AUTO_INCREMENT,
        `name` VARCHAR(64) NOT NULL,
        `polygon` LONGTEXT NOT NULL,
        `max_zombies` INT(11) NOT NULL DEFAULT 10,
        `loot_min` INT(11) NOT NULL DEFAULT 50,
        `loot_max` INT(11) NOT NULL DEFAULT 150,
        `active` TINYINT(1) NOT NULL DEFAULT 1,
        `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (`id`),
        UNIQUE KEY `name` (`name`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
]]

local MAX_NAME, MAX_POINTS = 64, 100
local DEFAULT_MAX = 10

local zones = {}           -- id -> zone
local zoneOrder = {}       -- liste ordonnée
local loaded = false

-- Runtime spawn state (pas persisté)
local zonePlayers = {}     -- zoneId -> { [src] = true }
local zoneOwner = {}       -- zoneId -> src
local zombieCount = {}     -- zoneId -> nombre de zombies "comptés" côté serveur

local function rateOk(source, key, ms)
    if Feat27 and Feat27.RateLimit then
        return Feat27.RateLimit(source, key, ms)
    end
    return true
end

local function staffAllowed(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    if xPlayer.hasPermission("builder_zombie") or xPlayer.hasPermission("dev") then
        return xPlayer
    end
    return nil
end

local function decode(value, fallback)
    if type(value) == "table" then return value end
    if type(value) ~= "string" or value == "" then return fallback end
    local ok, result = pcall(json.decode, value)
    if ok and type(result) == "table" then return result end
    return fallback
end

local function cleanText(value, max)
    if type(value) ~= "string" then return nil end
    value = value:gsub("%c", " "):gsub("%s+", " "):gsub("^ ", ""):gsub(" $", "")
    if value == "" then return nil end
    if #value > max then value = value:sub(1, max) end
    return value
end

local function cleanPolygon(value)
    if type(value) ~= "table" then return nil end
    local out = {}
    for i = 1, #value do
        local p = value[i]
        if p == nil then return nil end
        local x, y = tonumber(p.x), tonumber(p.y)
        if not x or not y or x ~= x or y ~= y or math.abs(x) > 20000 or math.abs(y) > 20000 then
            return nil
        end
        local z = tonumber(p.z)
        if not z or z ~= z or math.abs(z) > 5000 then z = 0.0 end
        out[#out + 1] = { x = x + 0.0, y = y + 0.0, z = z + 0.0 }
        if #out > MAX_POINTS then return nil end
    end
    if #out < 3 then return nil end
    return out
end

local function copyZone(zone)
    local polygon = {}
    for i = 1, #(zone.polygon or {}) do
        local p = zone.polygon[i]
        polygon[i] = { x = p.x, y = p.y, z = p.z or 0.0 }
    end
    return {
        id = zone.id,
        name = zone.name,
        polygon = polygon,
        max_zombies = zone.max_zombies,
        loot_min = zone.loot_min,
        loot_max = zone.loot_max,
        active = zone.active and true or false,
    }
end

local function zonesList()
    local out = {}
    for i = 1, #zoneOrder do
        local z = zones[zoneOrder[i]]
        if z then out[#out + 1] = copyZone(z) end
    end
    return out
end

local function fromRow(row)
    local polygon = cleanPolygon(decode(row.polygon, {})) or {}
    local lootMin = tonumber(row.loot_min) or (ZombieConfig and ZombieConfig.LootDefaultMin) or 50
    local lootMax = tonumber(row.loot_max) or (ZombieConfig and ZombieConfig.LootDefaultMax) or 150
    if lootMax < lootMin then lootMax = lootMin end
    return {
        id = tonumber(row.id),
        name = row.name,
        polygon = polygon,
        max_zombies = math.max(1, math.min(999, tonumber(row.max_zombies) or DEFAULT_MAX)),
        loot_min = math.max(0, math.min(5000, lootMin)),
        loot_max = math.max(0, math.min(5000, lootMax)),
        active = (tonumber(row.active) or 0) == 1,
    }
end

local function rebuildOrder()
    local ids = {}
    for id in pairs(zones) do ids[#ids + 1] = id end
    table.sort(ids)
    zoneOrder = ids
end

local function load()
    pcall(MySQL.query.await, TABLE_SQL)
    local ok, rows = pcall(MySQL.query.await, "SELECT * FROM `zombie_zones` ORDER BY `id` ASC")
    rows = (ok and type(rows) == "table") and rows or {}

    local map = {}
    for i = 1, #rows do
        local zone = fromRow(rows[i])
        if zone.id and #zone.polygon >= 3 then
            map[zone.id] = zone
            zombieCount[zone.id] = zombieCount[zone.id] or 0
        end
    end
    zones = map
    rebuildOrder()
    loaded = true
end

local function waitLoaded()
    local tries = 0
    while not loaded and tries < 100 do
        Wait(100)
        tries = tries + 1
    end
end

local function giveDirtyMoney(xPlayer, amount)
    amount = math.floor(tonumber(amount) or 0)
    if not xPlayer or amount <= 0 then return false end
    if IL and IL.GiveMoney then
        return IL.GiveMoney(xPlayer, "black_money", amount, "zombie-loot") ~= false
    end
    if xPlayer.addInventoryItem then
        return xPlayer.addInventoryItem("dirty_money", amount) ~= false
    end
    if xPlayer.addAccountMoney then
        xPlayer.addAccountMoney("black_money", amount, "zombie-loot")
        return true
    end
    return false
end

local function pickOwner(zoneId)
    local players = zonePlayers[zoneId]
    if not players then
        zoneOwner[zoneId] = nil
        return
    end

    local bestSrc = nil
    for src in pairs(players) do
        if GetPlayerPed(src) and GetPlayerPed(src) ~= 0 then
            -- Choix stable : plus petit source id
            if bestSrc == nil or src < bestSrc then
                bestSrc = src
            end
        else
            players[src] = nil
        end
    end

    local prev = zoneOwner[zoneId]
    if prev and prev ~= bestSrc then
        TriggerClientEvent("zombie:setOwner", prev, zoneId, false)
        TriggerClientEvent("zombie:clearZone", prev, zoneId)
        zombieCount[zoneId] = 0
    end

    zoneOwner[zoneId] = bestSrc
    if bestSrc then
        TriggerClientEvent("zombie:setOwner", bestSrc, zoneId, true)
    end
end

local function removePlayerFromZone(src, zoneId)
    local players = zonePlayers[zoneId]
    if not players then return end
    players[src] = nil
    if not next(players) then
        zonePlayers[zoneId] = nil
        local prev = zoneOwner[zoneId]
        zoneOwner[zoneId] = nil
        if prev then
            TriggerClientEvent("zombie:setOwner", prev, zoneId, false)
            TriggerClientEvent("zombie:clearZone", prev, zoneId)
        end
        zombieCount[zoneId] = 0
        return
    end
    if zoneOwner[zoneId] == src then
        pickOwner(zoneId)
    end
end

local function clearZoneRuntime(zoneId)
    local owner = zoneOwner[zoneId]
    local players = zonePlayers[zoneId]
    zonePlayers[zoneId] = nil
    zoneOwner[zoneId] = nil
    zombieCount[zoneId] = 0
    if owner then
        TriggerClientEvent("zombie:setOwner", owner, zoneId, false)
        TriggerClientEvent("zombie:clearZone", owner, zoneId)
    end
    if players then
        for src in pairs(players) do
            if src ~= owner then
                TriggerClientEvent("zombie:clearZone", src, zoneId)
            end
        end
    end
end

CreateThread(function()
    local tries = 0
    while not VFW.Ready and tries < 400 do
        Wait(250)
        tries = tries + 1
    end
    load()
    -- Joueurs déjà connectés (restart ressource / démarrage tardif)
    for _, playerId in ipairs(GetPlayers()) do
        TriggerClientEvent("zombie:syncZones", tonumber(playerId), zonesList())
    end
end)

AddEventHandler("vfw:playerLoaded", function(source)
    waitLoaded()
    TriggerClientEvent("zombie:syncZones", source, zonesList())
end)

AddEventHandler("playerDropped", function()
    local src = source
    for zoneId, players in pairs(zonePlayers) do
        if players[src] then
            removePlayerFromZone(src, zoneId)
        end
    end
end)

-- ── staff CRUD ──

RegisterServerCallback("zombie:getZones", function(source)
    waitLoaded()
    return zonesList()
end)

RegisterServerCallback("zombie:createZone", function(source, data)
    local src = source
    if not staffAllowed(src) then return { success = false, error = "Permission refusée" } end
    if not rateOk(src, "zombie:write", 250) then return { success = false, error = "Trop rapide" } end
    waitLoaded()

    if type(data) ~= "table" then return { success = false, error = "Données invalides" } end

    local name = cleanText(data.name, MAX_NAME)
    if not name then return { success = false, error = "Nom invalide" } end

    local polygon = cleanPolygon(data.polygon)
    if not polygon then return { success = false, error = "Polygone invalide (min. 3 points)" } end

    for _, z in pairs(zones) do
        if z.name == name then
            return { success = false, error = "Une zone porte déjà ce nom" }
        end
    end

    local maxZ = math.max(1, math.min(999, tonumber(data.max_zombies) or DEFAULT_MAX))
    local lootMin = (ZombieConfig and ZombieConfig.LootDefaultMin) or 50
    local lootMax = (ZombieConfig and ZombieConfig.LootDefaultMax) or 150

    local insertId
    local ok, err = pcall(function()
        insertId = MySQL.insert.await(
            "INSERT INTO `zombie_zones` (`name`, `polygon`, `max_zombies`, `loot_min`, `loot_max`, `active`) VALUES (?, ?, ?, ?, ?, 1)",
            { name, json.encode(polygon), maxZ, lootMin, lootMax }
        )
    end)
    if not ok or not insertId then
        return { success = false, error = "Enregistrement impossible" }
    end

    local zone = {
        id = tonumber(insertId),
        name = name,
        polygon = polygon,
        max_zombies = maxZ,
        loot_min = lootMin,
        loot_max = lootMax,
        active = true,
    }
    zones[zone.id] = zone
    zombieCount[zone.id] = 0
    rebuildOrder()

    TriggerClientEvent("zombie:syncZoneUpdate", -1, copyZone(zone))
    return { success = true, zone = copyZone(zone) }
end)

RegisterServerCallback("zombie:saveZone", function(source, zoneId, patch)
    local src = source
    if not staffAllowed(src) then return { success = false, error = "Permission refusée" } end
    if not rateOk(src, "zombie:write", 200) then return { success = false, error = "Trop rapide" } end
    waitLoaded()

    zoneId = tonumber(zoneId)
    local zone = zoneId and zones[zoneId]
    if not zone then return { success = false, error = "Zone introuvable" } end
    if type(patch) ~= "table" then return { success = false, error = "Données invalides" } end

    if patch.active ~= nil then
        zone.active = patch.active and true or false
    end
    if patch.max_zombies ~= nil then
        zone.max_zombies = math.max(1, math.min(999, tonumber(patch.max_zombies) or zone.max_zombies))
    end
    if patch.loot_min ~= nil then
        zone.loot_min = math.max(0, math.min(5000, tonumber(patch.loot_min) or zone.loot_min))
    end
    if patch.loot_max ~= nil then
        zone.loot_max = math.max(0, math.min(5000, tonumber(patch.loot_max) or zone.loot_max))
    end
    if zone.loot_max < zone.loot_min then
        zone.loot_max = zone.loot_min
    end

    local ok = pcall(MySQL.update.await,
        "UPDATE `zombie_zones` SET `active` = ?, `max_zombies` = ?, `loot_min` = ?, `loot_max` = ? WHERE `id` = ?",
        { zone.active and 1 or 0, zone.max_zombies, zone.loot_min, zone.loot_max, zone.id })
    if not ok then return { success = false, error = "Sauvegarde impossible" } end

    TriggerClientEvent("zombie:syncZoneUpdate", -1, copyZone(zone))
    if not zone.active then
        clearZoneRuntime(zone.id)
    else
        TriggerClientEvent("zombie:recheckZone", -1, zone.id)
    end

    return { success = true }
end)

RegisterServerCallback("zombie:deleteZone", function(source, zoneId)
    local src = source
    if not staffAllowed(src) then return { success = false, error = "Permission refusée" } end
    if not rateOk(src, "zombie:write", 250) then return { success = false, error = "Trop rapide" } end
    waitLoaded()

    zoneId = tonumber(zoneId)
    if not zoneId or not zones[zoneId] then
        return { success = false, error = "Zone introuvable" }
    end

    local ok = pcall(MySQL.update.await, "DELETE FROM `zombie_zones` WHERE `id` = ?", { zoneId })
    if not ok then return { success = false, error = "Suppression impossible" } end

    zones[zoneId] = nil
    rebuildOrder()
    clearZoneRuntime(zoneId)
    TriggerClientEvent("zombie:syncZoneDelete", -1, zoneId)

    return { success = true }
end)

-- ── spawn ownership ──

RegisterNetEvent("zombie:enterZone", function(zoneId)
    local src = source
    zoneId = tonumber(zoneId)
    if not zoneId or not zones[zoneId] or not zones[zoneId].active then return end
    if not rateOk(src, "zombie:enter:" .. zoneId, 400) then return end
    if not VFW.GetPlayerFromId(src) then return end

    zonePlayers[zoneId] = zonePlayers[zoneId] or {}
    zonePlayers[zoneId][src] = true
    zombieCount[zoneId] = zombieCount[zoneId] or 0

    if not zoneOwner[zoneId] then
        zoneOwner[zoneId] = src
        TriggerClientEvent("zombie:setOwner", src, zoneId, true)
    end
end)

RegisterNetEvent("zombie:exitZone", function(zoneId)
    local src = source
    zoneId = tonumber(zoneId)
    if not zoneId then return end
    removePlayerFromZone(src, zoneId)
end)

RegisterServerCallback("zombie:canSpawnBatch", function(source, zoneIds)
    local src = source
    if type(zoneIds) ~= "table" or #zoneIds == 0 then return {} end
    if not VFW.GetPlayerFromId(src) then return {} end

    local allowed = {}
    local reserved = {}

    for i = 1, #zoneIds do
        local zoneId = tonumber(zoneIds[i])
        if zoneId and zoneOwner[zoneId] == src then
            local zone = zones[zoneId]
            if zone and zone.active then
                local current = (zombieCount[zoneId] or 0) + (reserved[zoneId] or 0)
                if current < zone.max_zombies then
                    reserved[zoneId] = (reserved[zoneId] or 0) + 1
                    allowed[#allowed + 1] = zoneId
                end
            end
        end
    end

    for zoneId, count in pairs(reserved) do
        zombieCount[zoneId] = (zombieCount[zoneId] or 0) + count
    end

    return allowed
end)

RegisterNetEvent("zombie:zombiesRemovedBatch", function(removedByZone)
    local src = source
    if type(removedByZone) ~= "table" then return end
    if not VFW.GetPlayerFromId(src) then return end

    for zoneId, count in pairs(removedByZone) do
        zoneId = tonumber(zoneId)
        count = math.floor(tonumber(count) or 0)
        if zoneId and count > 0 and zoneOwner[zoneId] == src then
            zombieCount[zoneId] = math.max(0, (zombieCount[zoneId] or 0) - count)
        end
    end
end)

RegisterNetEvent("zombie:spawnFailedBatch", function(failedZones)
    local src = source
    if type(failedZones) ~= "table" then return end
    if not VFW.GetPlayerFromId(src) then return end

    local byZone = {}
    for i = 1, #failedZones do
        local zoneId = tonumber(failedZones[i])
        if zoneId and zoneOwner[zoneId] == src then
            byZone[zoneId] = (byZone[zoneId] or 0) + 1
        end
    end
    for zoneId, count in pairs(byZone) do
        zombieCount[zoneId] = math.max(0, (zombieCount[zoneId] or 0) - count)
    end
end)

RegisterNetEvent("zombie:loot", function(zoneId)
    local src = source
    zoneId = tonumber(zoneId)
    if not zoneId then return end
    if not rateOk(src, "zombie:loot", 1500) then
        TriggerClientEvent("zombie:lootResult", src, 0)
        return
    end

    local xPlayer = VFW.GetPlayerFromId(src)
    if not xPlayer then
        TriggerClientEvent("zombie:lootResult", src, 0)
        return
    end

    local zone = zones[zoneId]
    local minLoot = (zone and zone.loot_min) or (ZombieConfig and ZombieConfig.LootDefaultMin) or 50
    local maxLoot = (zone and zone.loot_max) or (ZombieConfig and ZombieConfig.LootDefaultMax) or 150
    if maxLoot < minLoot then maxLoot = minLoot end

    local amount = math.random(minLoot, maxLoot)
    if amount > 0 then
        giveDirtyMoney(xPlayer, amount)
    end
    TriggerClientEvent("zombie:lootResult", src, amount)
end)
