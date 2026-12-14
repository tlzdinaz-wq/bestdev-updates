local function hasKit(source, item)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return false end
    return xPlayer.haveItem(item, 1) == true
end

MiscB.Cb("core:mechanic:hasRepairKit", function(source)
    return hasKit(source, "repairkit") or hasKit(source, "fastrepairkit")
end)

MiscB.Cb("core:mechanic:hasCleanKit", function(source)
    return hasKit(source, "cleankit")
end)

MiscB.Cb("core:mechanic:hasCarroserieKit", function(source)
    return hasKit(source, "kitcarrosserie")
end)

MiscB.Cb("core:mechanic:hasCrochetageKit", function(source)
    return hasKit(source, "kit_de_crochetage_veh") or hasKit(source, "kit_de_crochetage")
end)

local function consumeFirst(xPlayer, items)
    for i = 1, #items do
        if xPlayer.haveItem(items[i], 1) then
            if xPlayer.removeInventoryItem(items[i], 1) then return true end
        end
    end
    return false
end

RegisterNetEvent("core:mechanic:repairEngine", function(netId)
    local source = source
    local net = tonumber(netId)
    if not net then return end
    if not MiscB.Rate(source, "repairengine", 1500) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    if not consumeFirst(xPlayer, { "repairkit", "fastrepairkit" }) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous n'avez pas de kit de reparation." })
        return
    end

    TriggerClientEvent("core:mechanic:repairEngine:apply", -1, net)
end)

RegisterNetEvent("core:mechanic:repairBodywork", function(netId, engineHealth)
    local source = source
    local net = tonumber(netId)
    if not net then return end
    if not MiscB.Rate(source, "repairbody", 1500) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    if not consumeFirst(xPlayer, { "kitcarrosserie" }) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous n'avez pas de kit de carrosserie." })
        return
    end

    local health = MiscB.ToNum(engineHealth, 1000.0)
    TriggerClientEvent("core:mechanic:repairBodywork:apply", -1, net, health)
end)

RegisterNetEvent("core:mechanic:cleanVehicle", function(netId)
    local source = source
    local net = tonumber(netId)
    if not net then return end
    if not MiscB.Rate(source, "cleanveh", 1500) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    if not consumeFirst(xPlayer, { "cleankit" }) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous n'avez pas de kit de nettoyage." })
        return
    end

    TriggerClientEvent("core:mechanic:cleanVehicle:apply", -1, net)
end)

local VEHICLE_REACH = 8.0

local function trimPlate(plate)
    return (plate:gsub("^%s+", ""):gsub("%s+$", ""))
end

local function canDeleteVehicles(xPlayer)
    return xPlayer.hasPermission("dv") or xPlayer.hasPermission("alt_delete_entity")
end

local function vehicleWithinReach(source, plate)
    local vehicles = VFW.Vehicles
    if not vehicles or not vehicles.FindEntityByPlate then return false end

    local entity = vehicles.FindEntityByPlate(plate)
    if not entity or not DoesEntityExist(entity) then return false end

    local coords = MiscB.PlayerCoords(source)
    if not coords then return false end

    return MiscB.Dist(coords, GetEntityCoords(entity)) <= VEHICLE_REACH
end

local function ownedRow(plate)
    local vehicles = VFW.Vehicles
    if not vehicles or not vehicles.GetByPlate then return nil end

    local normalized = vehicles.NormalizePlate and vehicles.NormalizePlate(plate) or plate
    return vehicles.GetByPlate(normalized) or vehicles.GetByPlate(plate)
end

--- Les forces de l'ordre choisissent quand le propriétaire pourra récupérer le véhicule (page de la fourrière).
MiscB.Cb("pound:canOrderHold", function(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    return xPlayer ~= nil and MiscB.IsLawEnforcement(xPlayer) == true
end)

local function formatHoldDate(ts)
    return os.date("%d/%m/%Y à %Hh%M", math.floor(tonumber(ts) or 0))
end

--- Prévient le propriétaire s'il est connecté.
local function notifyOwner(row, hold)
    if not row or type(row.owner) ~= "string" then return end
    local owner = VFW.GetPlayerFromIdentifier and VFW.GetPlayerFromIdentifier(row.owner)
    if not owner then return end
    local name = (type(row.label) == "string" and row.label ~= "" and row.label) or row.vehName or row.plate
    local text
    if hold and hold.seized then
        text = ("Votre véhicule %s (%s) a été saisi par l'État%s."):format(name, row.plate, hold.reason and (" : " .. hold.reason) or "")
    elseif hold and hold.releaseAt then
        text = ("Votre véhicule %s (%s) est en fourrière. Récupérable à partir du %s."):format(name, row.plate, formatHoldDate(hold.releaseAt))
    else
        text = ("Votre véhicule %s (%s) a été mis en fourrière."):format(name, row.plate)
    end
    VFW.ShowNotification(owner.source, { type = (hold and hold.seized) and "ROUGE" or "ORANGE", content = text })
end

RegisterNetEvent("vfw:mechanic:impound", function(plate, holdOptions)
    local source = source
    if type(plate) ~= "string" or #plate > 12 then return end
    if not MiscB.Rate(source, "impound", 1500) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local staffDelete = canDeleteVehicles(xPlayer)
    if not staffDelete
        and not MiscB.IsLawEnforcement(xPlayer)
        and not MiscB.HasJob(xPlayer, { "mechanic", "mecano", "bennys" }) then
        return
    end

    local normalized = trimPlate(plate)

    if not staffDelete and not vehicleWithinReach(source, normalized) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous devez être à proximité du véhicule." })
        return
    end

    local row = ownedRow(normalized)
    if not row then return end

    if row.pounded == 1 then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Ce véhicule est déjà en fourrière." })
        return
    end

    if not staffDelete and row.stored == 1 then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Ce véhicule est rangé dans un garage." })
        return
    end

    -- Condition de sortie : seules les forces de l'ordre peuvent en poser une ; toute autre mise en fourrière efface
    -- celle d'une ancienne saisie. On la valide avant de toucher au véhicule pour pouvoir refuser proprement.
    local holds = VFW.PoundHolds
    local wantsHold = type(holdOptions) == "table" and (holdOptions.mode == "until" or holdOptions.mode == "seized")
    if wantsHold and not MiscB.IsLawEnforcement(xPlayer) then wantsHold = false end
    if wantsHold and holdOptions.mode == "until" then
        local at = math.floor(tonumber(holdOptions.releaseAt) or 0)
        if at <= os.time() + 60 then
            VFW.ShowNotification(source, { type = "ROUGE", content = "La date de sortie choisie est déjà passée." })
            return
        end
    end

    MiscB.Update("UPDATE owned_vehicles SET pounded = 1, stored = 0 WHERE plate = ?", { row.plate })

    local hold = nil
    if holds then
        if wantsHold then
            local jobLabel = type(xPlayer.job) == "table" and (xPlayer.job.label or xPlayer.job.name) or nil
            local result, why = holds.Set(row.plate, holdOptions, xPlayer.name or xPlayer.getName and xPlayer.getName() or nil, jobLabel)
            if result == false then
                holds.Clear(row.plate)
                VFW.ShowNotification(source, { type = "ORANGE", content = "Véhicule mis en fourrière, mais sans condition : " .. tostring(why) .. "." })
            else
                hold = result
            end
        else
            holds.Clear(row.plate)
        end
    end

    if hold and hold.seized then
        VFW.ShowNotification(source, { type = "VERT", content = "Véhicule saisi par l'État." })
    elseif hold and hold.releaseAt then
        VFW.ShowNotification(source, { type = "VERT", content = "Véhicule mis en fourrière, récupérable à partir du " .. formatHoldDate(hold.releaseAt) .. "." })
    else
        VFW.ShowNotification(source, { type = "VERT", content = "Véhicule mis en fourrière." })
    end
    notifyOwner(row, hold)
end)

local tempKeys = {}

local function grantTemporaryKey(source, xPlayer, kind, plate)
    tempKeys[plate] = tempKeys[plate] or {}
    tempKeys[plate][tostring(source)] = kind

    Player(source).state:set("tempVehicleKey:" .. plate, kind, true)
    TriggerClientEvent("vfw:vehicle:keyTemporarly:added", source, kind, plate)
    TriggerEvent("vfw:vehicle:tempKeyAdded", source, kind, plate, xPlayer.identifier)
end

local function alreadyGranted(source, xPlayer, plate)
    local holders = tempKeys[plate]
    if holders and holders[tostring(source)] ~= nil then return true end

    if Staff29 and Staff29.HasTemporaryVehicleKey then
        return Staff29.HasTemporaryVehicleKey(plate, xPlayer.identifier) == true
    end

    return false
end

RegisterNetEvent("vfw:vehicle:keyTemporarly:add", function(keyType, plate)
    local source = source
    if type(plate) ~= "string" or #plate > 12 then return end
    if not MiscB.Rate(source, "tempKeyAdd", 1000) then return end

    local kind = MiscB.Str(keyType, 16) or "job"

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local normalized = trimPlate(plate)
    if not alreadyGranted(source, xPlayer, normalized) then return end

    grantTemporaryKey(source, xPlayer, kind, normalized)
end)

local function canClearVehicleKeys(source, xPlayer, plate, holders)
    if holders[tostring(source)] ~= nil then return true end
    if canDeleteVehicles(xPlayer) then return true end

    if not MiscB.IsLawEnforcement(xPlayer)
        and not MiscB.HasJob(xPlayer, { "mechanic", "mecano", "bennys" }) then
        return false
    end

    return vehicleWithinReach(source, plate)
end

--- Retire toutes les clés temporaires d'une plaque (sans contrôle de droits : l'appelant les a déjà faits).
--- Aussi appelée par /dv quand un véhicule est supprimé.
---@return boolean removed
local function clearTempKeys(normalized)
    local holders = tempKeys[normalized]
    if not holders then return false end

    tempKeys[normalized] = nil
    for src in pairs(holders) do
        local target = tonumber(src)
        if target and VFW.GetPlayerFromId(target) then
            Player(target).state:set("tempVehicleKey:" .. normalized, nil, true)
        end
    end

    TriggerClientEvent("vfw:vehicle:keyTemporarly:removed", -1, normalized)
    TriggerEvent("vfw:vehicle:tempKeyRemoved", normalized)
    return true
end

MiscB.ClearTempKeys = clearTempKeys

RegisterNetEvent("vfw:vehicle:keyTemporarly:remove", function(keyType, plate)
    local source = source
    if type(plate) ~= "string" or #plate > 12 then return end
    if not MiscB.Rate(source, "tempKeyRemove", 1000) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local normalized = plate:gsub("^%s+", ""):gsub("%s+$", "")
    local holders = tempKeys[normalized]
    if not holders then return end

    if not canClearVehicleKeys(source, xPlayer, normalized, holders) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous n'avez pas les clés de ce véhicule." })
        return
    end

    clearTempKeys(normalized)
end)

RegisterNetEvent("core:deletesyncItem", function(netId)
    local source = source
    local net = tonumber(netId)
    if not net then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local entity = NetworkGetEntityFromNetworkId(net)
    if not entity or entity == 0 or not DoesEntityExist(entity) then return end

    local entityType = GetEntityType(entity)
    if entityType ~= 2 and entityType ~= 3 then return end

    local coords = MiscB.PlayerCoords(source)
    if not coords or MiscB.Dist(coords, GetEntityCoords(entity)) > VEHICLE_REACH then return end

    DeleteEntity(entity)
    TriggerClientEvent("core:deletesyncItemC", -1, net)
end)

RegisterNetEvent("core:recupHerse", function()
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    if not MiscB.Rate(source, "herse", 800) then return end
    if not xPlayer.canCarryItem("herse", 1) then return end
    xPlayer.addInventoryItem("herse", 1)
end)

local vehAttachees = {}

RegisterNetEvent("core:GetVehAttachee", function()
    local source = source
    TriggerClientEvent("core:VehAttachee", source, vehAttachees)
end)

RegisterNetEvent("core:AddVehAttachee", function(towNetId, vehNetId)
    local source = source
    local tow, veh = tonumber(towNetId), tonumber(vehNetId)
    if not tow or not veh then return end

    vehAttachees[tostring(tow)] = veh
    TriggerClientEvent("core:VehAttachee", -1, vehAttachees)
end)

RegisterNetEvent("core:DeleteVehAttachee", function(towNetId)
    local source = source
    local tow = tonumber(towNetId)
    if not tow then return end

    vehAttachees[tostring(tow)] = nil
    TriggerClientEvent("core:VehAttachee", -1, vehAttachees)
end)

MiscB.Cb("core:jobs:server:getVeh", function(source, plate)
    if type(plate) ~= "string" or #plate > 12 then return nil, nil end
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil, nil end

    local normalized = plate:gsub("^%s+", ""):gsub("%s+$", "")
    local row = MiscB.Single([[
        SELECT c.firstname, c.lastname FROM owned_vehicles v
        LEFT JOIN characters c ON c.identifier = v.owner
        WHERE v.plate = ? LIMIT 1
    ]], { normalized })

    if not row then return nil, nil end
    return row.firstname or "", row.lastname or ""
end)

MiscB.Cb("core:jobs:server:haveKit", function(source, kind)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return false end

    if kind == "revive" then
        return xPlayer.haveItem("medikit", 1) or xPlayer.haveItem("medikit_sams", 1)
    end
    return xPlayer.haveItem("bandage", 1) or xPlayer.haveItem("medikit", 1)
end)

RegisterNetEvent("core:jobs:server:HealthPlayer", function(targetServerId)
    local source = source
    local target = tonumber(targetServerId)
    if not target then return end
    if not MiscB.Rate(source, "healplayer", 2000) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end

    if not consumeFirst(xPlayer, { "bandage", "medikit" }) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous n'avez pas de bandage." })
        return
    end

    local ped = GetPlayerPed(target)
    local health = ped ~= 0 and GetEntityHealth(ped) or 200
    TriggerClientEvent("core:jobs:client:HealthPlayer", target, math.min(200, health + 50))
end)

RegisterNetEvent("core:jobs:server:RevivePlayer", function(targetServerId)
    local source = source
    local target = tonumber(targetServerId)
    if not target then return end
    if not MiscB.Rate(source, "revive", 4000) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end

    if not consumeFirst(xPlayer, { "medikit_sams", "medikit" }) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous n'avez pas de kit de reanimation." })
        return
    end

    xTarget.revive()
end)

RegisterNetEvent("core:jobs:server:reviveanimrevived", function(targetServerId, heading, coords, location)
    local source = source
    local target = tonumber(targetServerId)
    if not target then return end
    if not VFW.GetPlayerFromId(target) then return end

    TriggerClientEvent("core:jobs:client:reviveanimrevived", target,
        MiscB.ToNum(heading, 0.0), MiscB.Plain(coords), location, source)
end)

RegisterNetEvent("core:jobs:server:reviveanimreviver", function(players)
    local source = source
    local target = tonumber(players)
    if not target then return end
    TriggerClientEvent("core:jobs:client:reviveanimreviver", source, target)
end)

RegisterNetEvent("vfw:server:nurse:heal", function()
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    if not MiscB.Rate(source, "nurse", 10000) then return end

    local price = 250
    local account = xPlayer.getAccount("bank")
    local balance = type(account) == "table" and (account.money or account.amount or 0) or (tonumber(account) or 0)
    if balance < price then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Fonds insuffisants pour payer les soins." })
        return
    end

    xPlayer.removeAccountMoney("bank", price, "infirmerie")
    xPlayer.revive()
    VFW.ShowNotification(source, { type = "VERT", content = "Vous avez ete soigne (" .. price .. "$)." })
end)

local activeCalls = {}
local callSeq = 0

RegisterNetEvent("core:alert:makeCall", function(jobName, coords, isSilent, message, unknown, category)
    local source = source
    local job = MiscB.Str(jobName, 64)
    local pos = MiscB.Plain(coords)
    local msg = MiscB.Str(message, 220) or ""
    if not job or not pos then return end
    if not MiscB.Rate(source, "alertcall", 1200) then return end

    local xPlayer = VFW.GetPlayerFromId(source)

    local targetData = { name = "" }
    if xPlayer and unknown ~= true then
        targetData.name = MiscB.CharName(xPlayer)
        targetData.source = source
    end

    callSeq = callSeq + 1
    local callId = callSeq
    activeCalls[callId] = {
        id = callId,
        job = job,
        pos = pos,
        targetData = targetData,
        message = msg,
        category = MiscB.Str(category, 32),
        createdAt = os.time(),
    }

    local receivers = MiscB.PlayersWithJobs(job)
    local sent = 0
    for i = 1, #receivers do
        local receiver = receivers[i]
        if receiver and receiver.source ~= source and MiscB.OnDuty(receiver) then
            TriggerClientEvent("core:alert:callIncoming", receiver.source, job, pos, targetData, msg, activeCalls[callId].category)
            sent = sent + 1
        end
    end

    if sent == 0 and isSilent ~= true and xPlayer then
        TriggerClientEvent("core:alert:takeCall", source, "noAnswer")
    end
end)

RegisterNetEvent("core:alert:callAccept", function(job, pos, targetData, category)
    local source = source
    local jobName = MiscB.Str(job, 64)
    local coords = MiscB.Plain(pos)
    if not jobName or not coords then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    TriggerClientEvent("core:alert:callAccepted", source, coords, MiscB.Str(category, 32))

    if type(targetData) == "table" and tonumber(targetData.source) then
        local caller = tonumber(targetData.source)
        if VFW.GetPlayerFromId(caller) then
            TriggerClientEvent("core:alert:takeCall", caller, "callTake")
        end
    end
end)

RegisterNetEvent("core:logs:shooting", function(weaponLabel, coords)
    local source = source
    local label = MiscB.Str(weaponLabel, 96) or "?"
    local pos = MiscB.Plain(coords)
    if not pos then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    if VFW.Logs and VFW.Logs.Simple then
        VFW.Logs.Simple("general.shooting", "Tir",
            ("%s a tire avec %s en %.1f %.1f %.1f"):format(MiscB.CharName(xPlayer), label, pos.x, pos.y, pos.z))
    end
end)

RegisterNetEvent("core:testPoudre", function()
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    xPlayer.setMeta("gunpowder", os.time())
end)

local douilles = {}
local douilleSeq = 0

RegisterNetEvent("core:jobs:server:shootingcases", function(coords, weaponGroup, lastWeaponId)
    local source = source
    local pos = MiscB.Plain(coords)
    if not pos then return end
    if not MiscB.Rate(source, "douille", 500) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    douilleSeq = douilleSeq + 1
    local data = {
        id = douilleSeq,
        pos = pos,
        time = os.time(),
        typeAmmo = tonumber(weaponGroup) or 0,
        weaponId = lastWeaponId,
        owner = xPlayer.identifier,
        ownerName = MiscB.CharName(xPlayer),
    }
    douilles[douilleSeq] = data

    local nearby = VFW.GetPlayersInRadius(vector3(pos.x, pos.y, pos.z), 150.0)
    for i = 1, #nearby do
        TriggerClientEvent("core:jobs:client:shootingcases", nearby[i].source, data)
    end
end)

RegisterNetEvent("core:jobs:server:addDouille", function(data)
    local source = source
    if type(data) ~= "table" then return end
    local id = MiscB.ToInt(data.id, 1)
    if not id then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local stored = douilles[id]
    if not stored then return end
    douilles[id] = nil

    if not xPlayer.canCarryItem("douille", 1) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Inventaire plein." })
        return
    end

    xPlayer.addInventoryItem("douille", 1, {
        time = stored.time,
        typeAmmo = stored.typeAmmo,
        owner = stored.ownerName,
        identifier = stored.owner,
    })
end)

-- Zones de circulation (limites de vitesse) : table `job_traffic_zones` (id, job, data JSON). Posées par la
-- police (MDT, onglet circulation) ou par le staff (Gestion > Zones de circulation).
--
-- L'identifiant d'une zone est celui de la base, partout (`id` et `zoneId`). Avant, `zoneId` était le numéro
-- de nœud de route du client qui l'avait créée : sans valeur pour les autres joueurs, de sorte que
-- supprimer une zone visait une mauvaise ligne et ne la retirait pas de chez les autres.
local trafficZones = {}
local trafficLoaded = false
local trafficLoading = false

MiscB.Traffic = {}

local TRAFFIC_MIN_RADIUS, TRAFFIC_MAX_RADIUS = 5.0, 1000.0
local TRAFFIC_MIN_SPEED, TRAFFIC_MAX_SPEED = 5, 300
local TRAFFIC_MAX_ZONES = 300

local function loadTraffic()
    if trafficLoaded then return end
    if trafficLoading then
        local waited = 0
        while not trafficLoaded and waited < 5000 do
            Wait(10)
            waited = waited + 10
        end
        return
    end
    trafficLoading = true
    local rows = MiscB.Query("SELECT id, job, data FROM job_traffic_zones", {})
    for i = 1, #rows do
        local zone = VFW.DB.Decode(rows[i].data, {})
        if type(zone) == "table" and type(zone.zonePos) == "table" then
            zone.id = rows[i].id
            zone.zoneId = rows[i].id
            zone.job = rows[i].job
            trafficZones[rows[i].id] = zone
        end
    end
    trafficLoaded = true
    trafficLoading = false
end

--- Une zone reçue d'un client, remise au propre : position, rayon, limite et nom contrôlés.
---@return table|nil zone, string|nil reason
function MiscB.Traffic.Clean(zone)
    if type(zone) ~= "table" then return nil, "Zone invalide." end

    local pos = type(zone.zonePos) == "table" and zone.zonePos or {}
    local x, y, z = tonumber(pos.x), tonumber(pos.y), tonumber(pos.z)
    if not (x and y and z) then return nil, "Position invalide." end

    local radius = tonumber(zone.zoneRadius)
    if not radius or radius < TRAFFIC_MIN_RADIUS or radius > TRAFFIC_MAX_RADIUS then
        return nil, "Rayon invalide (5 à 1000 m)."
    end

    local speed = tonumber(zone.zoneSpeed)
    if not speed or speed < TRAFFIC_MIN_SPEED or speed > TRAFFIC_MAX_SPEED then
        return nil, "Limite invalide (5 à 300 km/h)."
    end

    local name = tostring(zone.zoneName or ""):gsub("%c", " "):gsub("^%s+", ""):gsub("%s+$", "")
    if #name > 60 then name = name:sub(1, 60) end
    if name == "" then name = "Zone" end

    return {
        zoneName = name,
        zonePos = { x = x, y = y, z = z },
        zoneRadius = radius,
        zoneSpeed = speed,
        zoneDuration = tonumber(zone.zoneDuration) or 30,
    }
end

local function publishable(clean, id, job)
    local zone = {}
    for key, value in pairs(clean) do zone[key] = value end
    zone.id = id
    zone.zoneId = id
    zone.job = job
    return zone
end

function MiscB.Traffic.List()
    loadTraffic()
    local out = {}
    for _, zone in pairs(trafficZones) do
        out[#out + 1] = zone
    end
    table.sort(out, function(a, b) return a.id < b.id end)
    return out
end

---@return table|nil zone, string|nil reason
function MiscB.Traffic.Add(clean, job)
    loadTraffic()

    local count = 0
    for _ in pairs(trafficZones) do count = count + 1 end
    if count >= TRAFFIC_MAX_ZONES then return nil, "Trop de zones (300 au plus)." end

    local id = MiscB.Insert("INSERT INTO job_traffic_zones (job, data) VALUES (?, ?)", { job or "", VFW.DB.Encode(clean) })
    if not id then return nil, "Enregistrement impossible." end

    local zone = publishable(clean, id, job or "")
    trafficZones[id] = zone
    TriggerClientEvent("core:jobs:traffic:addclient", -1, zone)
    return zone
end

---@return table|nil zone, string|nil reason
function MiscB.Traffic.Update(id, clean)
    loadTraffic()
    local current = trafficZones[id]
    if not current then return nil, "Zone introuvable." end

    -- Pas de test sur le nombre de lignes : MariaDB n'en compte aucune quand rien ne change.
    MiscB.Update("UPDATE job_traffic_zones SET data = ? WHERE id = ?", { VFW.DB.Encode(clean), id })

    local zone = publishable(clean, id, current.job)
    trafficZones[id] = zone
    TriggerClientEvent("core:jobs:traffic:removeclient", -1, id)
    TriggerClientEvent("core:jobs:traffic:addclient", -1, zone)
    return zone
end

function MiscB.Traffic.Remove(id)
    loadTraffic()
    local existed = trafficZones[id] ~= nil
    trafficZones[id] = nil
    MiscB.Update("DELETE FROM job_traffic_zones WHERE id = ?", { id })
    TriggerClientEvent("core:jobs:traffic:removeclient", -1, id)
    return existed
end

MiscB.Cb("core:jobs:traffic:get", function(source)
    return MiscB.Traffic.List()
end)

-- Création depuis le MDT : rend la zone avec son identifiant en base.
MiscB.Cb("core:jobs:traffic:create", function(source, zone)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return nil end

    local clean, reason = MiscB.Traffic.Clean(zone)
    if not clean then
        MiscB.Notify(source, reason)
        return nil
    end

    local created, err = MiscB.Traffic.Add(clean, MiscB.JobName(xPlayer))
    if not created then
        MiscB.Notify(source, err)
        return nil
    end
    return created
end)

-- Ancien chemin (événement), gardé avec les mêmes contrôles.
RegisterNetEvent("core:jobs:traffic:add", function(zone)
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return end

    local clean = MiscB.Traffic.Clean(zone)
    if not clean then return end
    MiscB.Traffic.Add(clean, MiscB.JobName(xPlayer))
end)

RegisterNetEvent("core:jobs:traffic:remove", function(zoneId)
    local source = source
    local id = MiscB.ToInt(zoneId, 1)
    if not id then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return end

    MiscB.Traffic.Remove(id)
end)

AddEventHandler("vfw:playerLoaded", function(source)
    CreateThread(function()
        Wait(4000)
        loadTraffic()
        for _, zone in pairs(trafficZones) do
            TriggerClientEvent("core:jobs:traffic:addclient", source, zone)
        end
    end)
end)

local bracelets = {}
local braceletBlips = {}

local BRACELET_ITEM = "bracelet_electronique"
local BRACELET_RANGE = 8.0

--- État du bracelet d'un joueur : nil s'il n'en porte pas, sinon { since, item } (item : posé avec un objet, rendu au retrait).
--- La mémoire est perdue au redémarrage mais pas les métadonnées du personnage : on les lit en second.
local function braceletInfo(xTarget)
    local entry = bracelets[xTarget.identifier]
    if entry then return entry end

    local meta = xTarget.getMeta and xTarget.getMeta("bracelet")
    if meta == true then return { since = os.time(), item = false } end
    if type(meta) == "table" and meta.isBracelet == true then
        return { since = tonumber(meta.since) or os.time(), item = meta.item == true }
    end
    return nil
end

--- Retire du plan des agents qui suivent les bracelets le point d'un porteur qui n'en a plus.
local function dropBraceletBlip(wearerSource)
    for watcher in pairs(braceletBlips) do
        TriggerClientEvent("CORE:JOBS:BLIP:ACTIONS", watcher, { ACTION = "DELETE", VALUE = wearerSource })
    end
end

local function notifyBraceletMdt()
    local players = GetPlayers()
    for i = 1, #players do
        local sid = tonumber(players[i])
        local xWatcher = sid and VFW.GetPlayerFromId(sid) or nil
        if xWatcher and MiscB.IsLawEnforcement(xWatcher) then
            TriggerClientEvent("mdtApple:update", sid, { type = "bracelets" })
        end
    end
end

--- Pose (status = true) ou retire (false) le bracelet. L'état vit en mémoire pour le panneau de la police et dans les
--- métadonnées du personnage, sous la forme `bracelet = { isBracelet, since, item }` que lit le client : il survit ainsi
--- à une reconnexion et à un redémarrage. La tablette MDT lit cette même table pour le suivi live.
local function applyBracelet(xTarget, status, withItem)
    if status then
        local since = os.time()
        bracelets[xTarget.identifier] = { source = xTarget.source, since = since, item = withItem == true }
        xTarget.setMeta("bracelet", { isBracelet = true, since = since, item = withItem == true })
    else
        bracelets[xTarget.identifier] = nil
        xTarget.setMeta("bracelet", { isBracelet = false })
        dropBraceletBlip(xTarget.source)
    end

    TriggerClientEvent("core:jobs:setBracelet", xTarget.source, status)
    notifyBraceletMdt()
end

--- Vérifications communes à la pose et au retrait depuis le menu police. Renvoie xPlayer, xTarget, info (nil si la cible
--- n'a pas de bracelet), ou nil et le motif du refus.
local function braceletCheck(source, targetServerId)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then
        return nil, "Réservé aux forces de l'ordre."
    end

    local target = tonumber(targetServerId)
    local xTarget = target and target ~= source and VFW.GetPlayerFromId(target) or nil
    if not xTarget then return nil, "Aucun citoyen à proximité." end

    if MiscB.Dist(MiscB.PlayerCoords(source), MiscB.PlayerCoords(target)) > BRACELET_RANGE then
        return nil, "Le citoyen est trop loin."
    end

    local Inv = VFW.Inventory
    if not (Inv and Inv.HasItem and Inv.GivePlayerItem and Inv.TakePlayerItem) then
        return nil, "L'inventaire est indisponible."
    end

    local info = braceletInfo(xTarget)
    if not info and not Inv.HasItem(xPlayer, BRACELET_ITEM, 1) then
        return nil, "Vous n'avez pas de bracelet électronique sur vous."
    end
    if info and info.item and Inv.CanCarry and not Inv.CanCarry(xPlayer, BRACELET_ITEM, 1) then
        return nil, "Votre inventaire est trop lourd pour récupérer le bracelet."
    end
    return xPlayer, xTarget, info
end

--- Pose ou retire le bracelet. `useItem` : la pose consomme un objet « bracelet_electronique » (menu police) ; sans lui
--- (menu radial) rien n'est consommé. Un bracelet posé avec un objet le rend à l'agent qui le retire, par quelque menu que ce soit.
local function toggleBracelet(source, xPlayer, xTarget, info, useItem)
    local Inv = VFW.Inventory

    if info then
        if info.item then
            local given = Inv and Inv.GivePlayerItem and Inv.GivePlayerItem(xPlayer, BRACELET_ITEM, 1, nil, true)
            if (given or 0) < 1 then
                MiscB.Notify(source, "Votre inventaire est plein : impossible de récupérer le bracelet.")
                return false
            end
        end
        applyBracelet(xTarget, false)
        MiscB.Notify(source, "Bracelet retiré.", "VERT")
        MiscB.Notify(xTarget.source, "Votre bracelet électronique a été retiré.", "VERT")
        return true
    end

    if useItem then
        local taken = Inv and Inv.TakePlayerItem and Inv.TakePlayerItem(xPlayer, BRACELET_ITEM, 1, true)
        if (taken or 0) < 1 then
            MiscB.Notify(source, "Vous n'avez pas de bracelet électronique sur vous.")
            return false
        end
    end

    applyBracelet(xTarget, true, useItem == true)
    MiscB.Notify(source, ("Bracelet posé sur %s."):format(MiscB.CharName(xTarget)), "VERT")
    MiscB.Notify(xTarget.source, "Un bracelet électronique vous a été posé.")
    return true
end

-- Menu police : le client interroge d'abord le serveur (avant l'animation), puis déclenche la pose ou le retrait.
MiscB.Cb("police:canToggleBracelet", function(source, targetServerId)
    if not MiscB.Rate(source, "braceletCheck", 500) then return false end

    local xPlayer, reason = braceletCheck(source, targetServerId)
    if not xPlayer then
        MiscB.Notify(source, reason)
        return false
    end
    return true
end)

RegisterNetEvent("police:toggleBracelet", function(targetServerId)
    local source = source
    if not MiscB.Rate(source, "bracelet", 1500) then return end

    local xPlayer, xTarget, info = braceletCheck(source, targetServerId)
    if not xPlayer then
        MiscB.Notify(source, xTarget) -- sans agent valide, le 2e retour est le motif du refus
        return
    end

    toggleBracelet(source, xPlayer, xTarget, info, true)
end)

-- Menu radial : pose et retrait sans objet, comme avant ; le serveur vérifie désormais aussi la distance.
RegisterNetEvent("core:jobs:setBracelet", function(targetServerId)
    local source = source
    local target = tonumber(targetServerId)
    if not target then return end
    if not MiscB.Rate(source, "bracelet", 1500) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end
    if not MiscB.IsLawEnforcement(xPlayer) then return end
    if MiscB.Dist(MiscB.PlayerCoords(source), MiscB.PlayerCoords(target)) > BRACELET_RANGE then return end

    toggleBracelet(source, xPlayer, xTarget, braceletInfo(xTarget), false)
end)

-- Un porteur qui se reconnecte (ou après un redémarrage) retrouve sa place dans le panneau de la police.
AddEventHandler("vfw:playerLoaded", function(source)
    CreateThread(function()
        Wait(4000)
        local xPlayer = VFW.GetPlayerFromId(source)
        if not xPlayer then return end

        local info = braceletInfo(xPlayer)
        if info then
            bracelets[xPlayer.identifier] = { source = source, since = info.since, item = info.item == true }
        end
    end)
end)

RegisterNetEvent("core:jobs:activeBlips", function(activeState)
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return end

    if activeState == true then
        braceletBlips[source] = true
    else
        braceletBlips[source] = nil
        TriggerClientEvent("CORE:JOBS:BLIP:ACTIONS", source, { ACTION = "DELETE", VALUE = "ALL" })
    end
end)

AddEventHandler("vfw:playerDropped", function(source)
    braceletBlips[source] = nil
end)

--- Position de chaque porteur en ligne, au format attendu par le client (factions/bracelet.lua).
local function braceletPositions()
    local out = {}
    for identifier in pairs(bracelets) do
        local xTarget = VFW.GetPlayerFromIdentifier(identifier)
        local ped = xTarget and GetPlayerPed(xTarget.source)
        if ped and ped ~= 0 then
            out[tostring(xTarget.source)] = {
                NAME = MiscB.CharName(xTarget),
                COORDS = { POS = GetEntityCoords(ped), HEADING = GetEntityHeading(ped) },
            }
        end
    end
    return out
end

-- Les agents qui ont activé les blips du panneau reçoivent la position des porteurs toutes les 3 secondes.
CreateThread(function()
    while true do
        Wait(3000)
        if next(braceletBlips) then
            local positions
            for watcher in pairs(braceletBlips) do
                local xWatcher = VFW.GetPlayerFromId(watcher)
                if xWatcher and MiscB.IsLawEnforcement(xWatcher) then
                    positions = positions or braceletPositions()
                    TriggerClientEvent("CORE:JOBS:BLIP:ACTIONS", watcher, { ACTION = "LIST", VALUE = positions })
                else
                    braceletBlips[watcher] = nil
                end
            end
        end
    end
end)

MiscB.Cb("police:getBraceletPlayers", function(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return {} end

    local out = {}
    for identifier, data in pairs(bracelets) do
        local xTarget = VFW.GetPlayerFromIdentifier(identifier)
        if xTarget then
            local ped = GetPlayerPed(xTarget.source)
            local coords = (ped and ped ~= 0) and GetEntityCoords(ped) or (xTarget.getCoords and xTarget.getCoords()) or nil
            if coords then
                out[#out + 1] = {
                    serverId = xTarget.source,
                    identifier = identifier,
                    name = MiscB.CharName(xTarget),
                    online = true,
                    x = coords.x + 0.0,
                    y = coords.y + 0.0,
                    z = coords.z + 0.0,
                    heading = (ped and ped ~= 0) and GetEntityHeading(ped) or 0.0,
                    since = data.since,
                    zone = "Position live",
                }
            end
        else
            out[#out + 1] = {
                identifier = identifier,
                name = identifier,
                online = false,
                x = 0.0, y = 0.0, z = 0.0,
                since = data.since,
                zone = "Hors ligne",
            }
        end
    end
    table.sort(out, function(a, b)
        if a.online ~= b.online then return a.online end
        return tostring(a.name or "") < tostring(b.name or "")
    end)
    return out
end)

--- Retrait uniquement depuis le MDT (la pose se fait via menu métier / radial).
MiscB.Cb("police:mdt:setBracelet", function(source, data)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then
        return { success = false, message = "Non autorisé." }
    end
    if type(data) ~= "table" then
        return { success = false, message = "Données invalides." }
    end
    if not MiscB.Rate(source, "mdtBracelet", 800) then
        return { success = false, message = "Trop rapide." }
    end

    local status = data.status == true or data.status == 1 or data.status == "true" or data.status == "1"
    if status then
        return { success = false, message = "Pose uniquement via le menu métier (Bracelet électronique)." }
    end

    local xTarget = nil
    local sid = tonumber(data.serverId or data.targetId)
    if sid then
        xTarget = VFW.GetPlayerFromId(sid)
    elseif type(data.identifier) == "string" and data.identifier ~= "" then
        xTarget = VFW.GetPlayerFromIdentifier(data.identifier)
    end
    if not xTarget then
        return { success = false, message = "Citoyen hors ligne ou introuvable." }
    end

    local Inv = VFW.Inventory
    local info = braceletInfo(xTarget)
    if not info then
        return { success = false, message = "Aucun bracelet à retirer." }
    end
    if info.item and Inv and Inv.GivePlayerItem then
        Inv.GivePlayerItem(xPlayer, BRACELET_ITEM, 1, nil, true)
    end
    applyBracelet(xTarget, false)
    MiscB.Notify(source, "Bracelet retiré.", "VERT")
    MiscB.Notify(xTarget.source, "Votre bracelet électronique a été retiré.", "VERT")
    return { success = true }
end)

MiscB.Cb("police:braceletShock", function(source, data)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local target = tonumber(data.serverId or data.targetId)
    if not target or not VFW.GetPlayerFromId(target) then return { success = false } end

    TriggerClientEvent("police:braceletShock", target)
    return { success = true }
end)

MiscB.Cb("police:braceletMessage", function(source, data)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local target = tonumber(data.serverId or data.targetId)
    local message = MiscB.Str(data.message, 300)
    if not target or not message or not VFW.GetPlayerFromId(target) then return { success = false } end

    TriggerClientEvent("police:braceletMessage", target, message)
    return { success = true }
end)

local boots = {}

RegisterNetEvent("core:jobs:vehicle:applyBoot", function(vehicleNetId, propNetId, bone)
    local source = source
    local veh = tonumber(vehicleNetId)
    local prop = tonumber(propNetId)
    if not veh then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return end

    local entity = NetworkGetEntityFromNetworkId(veh)
    if not entity or entity == 0 or not DoesEntityExist(entity) then return end

    boots[veh] = { prop = prop, bone = tonumber(bone) or 0 }

    local state = Entity(entity).state
    state:set("hasBoot", true, true)
    state:set("bootWheel", tonumber(bone) or 0, true)
    state:set("bootPropNet", prop, true)
end)

RegisterNetEvent("core:jobs:vehicle:updateBootProp", function(vehNet, propNet)
    local source = source
    local veh, prop = tonumber(vehNet), tonumber(propNet)
    if not veh or not prop then return end
    if not boots[veh] then return end

    boots[veh].prop = prop
    local entity = NetworkGetEntityFromNetworkId(veh)
    if entity and entity ~= 0 and DoesEntityExist(entity) then
        Entity(entity).state:set("bootPropNet", prop, true)
    end
end)

RegisterNetEvent("core:jobs:vehicle:removeBoot", function(vehicleNetId)
    local source = source
    local veh = tonumber(vehicleNetId)
    if not veh then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return end

    boots[veh] = nil
    local entity = NetworkGetEntityFromNetworkId(veh)
    if entity and entity ~= 0 and DoesEntityExist(entity) then
        local state = Entity(entity).state
        state:set("hasBoot", false, true)
        state:set("bootWheel", nil, true)
        state:set("bootPropNet", nil, true)
    end

    TriggerClientEvent("core:jobs:vehicle:cleanupBoot", -1, veh)
end)

RegisterNetEvent("core:jobs:vehicle:returnSabot", function()
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    if not MiscB.Rate(source, "sabot", 800) then return end
    if not xPlayer.canCarryItem("sabot", 1) then return end
    xPlayer.addInventoryItem("sabot", 1)
end)

MiscB.Cb("core:jobs:vehicle:useSabot", function(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return false end
    if not xPlayer.haveItem("sabot", 1) then return false end
    return xPlayer.removeInventoryItem("sabot", 1) == true
end)

local armories = {}
local equipments = {}

local function loadArmories()
    armories = {}
    local rows = MiscB.Query("SELECT * FROM job_armories", {})
    for i = 1, #rows do
        local row = rows[i]
        armories[row.id] = {
            id = row.id,
            name = row.name,
            jobs = VFW.DB.Decode(row.jobs, {}),
            pos = VFW.DB.Decode(row.pos, nil),
            npcPos = VFW.DB.Decode(row.npc_pos, nil),
            npcModel = row.npc_model,
            blipEnabled = VFW.DB.IsSet(row.blip_enabled),
            blipSprite = row.blip_sprite,
            blipColor = row.blip_color,
            blipScale = row.blip_scale,
            active = VFW.DB.IsSet(row.active),
            logsAllowedGrades = VFW.DB.Decode(row.logs_allowed_grades, {}),
        }
    end
end

--- Recharge les armureries et pousse la nouvelle liste aux joueurs.
---
--- Le builder du menu staff vit dans un autre fichier et ne voit pas ce cache :
--- il passe par ici apres chaque modification.
function MiscB.ReloadArmories()
    loadArmories()
    TriggerClientEvent("core:jobArmory:sync", -1, armories)
end

local function loadEquipments()
    equipments = {}
    local rows = MiscB.Query("SELECT * FROM job_equipments", {})
    for i = 1, #rows do
        local row = rows[i]
        equipments[row.id] = {
            id = row.id,
            name = row.name,
            jobs = VFW.DB.Decode(row.jobs, {}),
            pos = VFW.DB.Decode(row.pos, nil),
            npcPos = VFW.DB.Decode(row.npc_pos, nil),
            npcModel = row.npc_model,
            blipEnabled = VFW.DB.IsSet(row.blip_enabled),
            blipSprite = row.blip_sprite,
            blipColor = row.blip_color,
            blipScale = row.blip_scale,
            active = VFW.DB.IsSet(row.active),
        }
    end
end

CreateThread(function()
    local tries = 0
    while not VFW.Ready and tries < 300 do
        Wait(100)
        tries = tries + 1
    end
    Wait(3500)
    loadArmories()
    loadEquipments()
end)

RegisterNetEvent("core:jobArmory:requestSync", function()
    local source = source
    TriggerClientEvent("core:jobArmory:sync", source, armories)
end)

RegisterNetEvent("core:jobEquipment:requestSync", function()
    local source = source
    TriggerClientEvent("core:jobEquipment:sync", source, equipments)
end)

local function playerInArmory(xPlayer, armory)
    if not armory or type(armory.jobs) ~= "table" then return false end
    local job = MiscB.JobName(xPlayer)
    if not job then return false end
    for i = 1, #armory.jobs do
        if armory.jobs[i] == job then return true end
    end
    return false
end

local function buildStockList(rows, xPlayer)
    local out = {}
    for i = 1, #rows do
        local row = rows[i]
        if (tonumber(row.min_grade) or 0) <= MiscB.GradeLevel(xPlayer) then
            local playerCount = 0
            local item = xPlayer.getInventoryItem(row.item_name)
            if type(item) == "table" then playerCount = tonumber(item.count) or 0 end

            out[#out + 1] = {
                id = row.id,
                item_name = row.item_name,
                label = row.label,
                max_stock = row.max_stock,
                current_out = row.current_out or 0,
                available = math.max(0, (tonumber(row.max_stock) or 0) - (tonumber(row.current_out) or 0)),
                playerHas = playerCount > 0,
                playerHasCount = playerCount,
                maxPerPlayer = row.max_per_player or 1,
            }
        end
    end
    return out
end

MiscB.Cb("core:jobArmory:getWeaponsForPlayer", function(source, armoryId)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return {}, false end

    local id = MiscB.ToInt(armoryId, 1)
    local armory = id and armories[id] or nil
    if not armory or not playerInArmory(xPlayer, armory) then return {}, false end

    local rows = MiscB.Query("SELECT * FROM job_armory_weapons WHERE armory_id = ? ORDER BY display_order ASC, id ASC", { id })
    return buildStockList(rows, xPlayer), MiscB.IsBoss(xPlayer)
end)

MiscB.Cb("core:jobEquipment:getItemsForPlayer", function(source, equipmentId)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return {}, false end

    local id = MiscB.ToInt(equipmentId, 1)
    local equipment = id and equipments[id] or nil
    if not equipment or not playerInArmory(xPlayer, equipment) then return {}, false end

    local rows = MiscB.Query("SELECT * FROM job_equipment_items WHERE equipment_id = ? ORDER BY id ASC", { id })
    return buildStockList(rows, xPlayer), MiscB.IsBoss(xPlayer)
end)

local function logArmory(armoryId, xPlayer, itemName, action, quantity)
    MiscB.Insert([[
        INSERT INTO job_armory_logs (armory_id, identifier, player_name, item_name, action, quantity, created_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
    ]], { armoryId, xPlayer.identifier, MiscB.CharName(xPlayer), itemName, action, quantity })
end

local function logEquipment(equipmentId, xPlayer, itemName, action, quantity)
    MiscB.Insert([[
        INSERT INTO job_equipment_logs (equipment_id, identifier, player_name, item_name, action, quantity, created_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
    ]], { equipmentId, xPlayer.identifier, MiscB.CharName(xPlayer), itemName, action, quantity })
end

MiscB.Cb("core:jobArmory:takeWeapon", function(source, weaponId)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return { success = false, message = "Joueur introuvable." } end

    local id = MiscB.ToInt(weaponId, 1)
    if not id then return { success = false, message = "Cette arme n'est pas valide." } end

    local row = MiscB.Single("SELECT * FROM job_armory_weapons WHERE id = ? LIMIT 1", { id })
    if not row then return { success = false, message = "Arme introuvable." } end

    local armory = armories[row.armory_id]
    if not armory or not playerInArmory(xPlayer, armory) then
        return { success = false, message = "Acces refuse." }
    end
    if (tonumber(row.min_grade) or 0) > MiscB.GradeLevel(xPlayer) then
        return { success = false, message = "Grade insuffisant." }
    end
    if (tonumber(row.current_out) or 0) >= (tonumber(row.max_stock) or 0) then
        return { success = false, message = "Stock epuise." }
    end

    local item = xPlayer.getInventoryItem(row.item_name)
    local count = type(item) == "table" and (tonumber(item.count) or 0) or 0
    if count >= (tonumber(row.max_per_player) or 1) then
        return { success = false, message = "Vous en avez deja assez." }
    end
    if not xPlayer.canCarryItem(row.item_name, 1) then
        return { success = false, message = "Inventaire plein." }
    end

    xPlayer.addInventoryItem(row.item_name, 1)
    MiscB.Update("UPDATE job_armory_weapons SET current_out = current_out + 1 WHERE id = ?", { id })
    logArmory(row.armory_id, xPlayer, row.item_name, "take", 1)

    return { success = true, message = "Arme recuperee." }
end)

MiscB.Cb("core:jobArmory:returnWeapon", function(source, weaponId)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return { success = false, message = "Joueur introuvable." } end

    local id = MiscB.ToInt(weaponId, 1)
    if not id then return { success = false, message = "Cette arme n'est pas valide." } end

    local row = MiscB.Single("SELECT * FROM job_armory_weapons WHERE id = ? LIMIT 1", { id })
    if not row then return { success = false, message = "Arme introuvable." } end

    if not xPlayer.haveItem(row.item_name, 1) then
        return { success = false, message = "Vous n'avez pas cette arme." }
    end
    if not xPlayer.removeInventoryItem(row.item_name, 1) then
        return { success = false, message = "Impossible de rendre l'arme." }
    end

    MiscB.Update("UPDATE job_armory_weapons SET current_out = GREATEST(0, current_out - 1) WHERE id = ?", { id })
    logArmory(row.armory_id, xPlayer, row.item_name, "return", 1)

    return { success = true, message = "Arme rendue." }
end)

MiscB.Cb("core:jobArmory:getLogs", function(source, armoryId, limit)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsBoss(xPlayer) then return {} end

    local id = MiscB.ToInt(armoryId, 1)
    if not id then return {} end
    local max = MiscB.ToInt(limit, 1, 200) or 50

    return MiscB.Query(
        "SELECT * FROM job_armory_logs WHERE armory_id = ? ORDER BY id DESC LIMIT " .. max,
        { id }
    )
end)

MiscB.Cb("core:jobEquipment:takeItem", function(source, itemId, quantity)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return { success = false, message = "Joueur introuvable." } end

    local id = MiscB.ToInt(itemId, 1)
    local qty = MiscB.ToInt(quantity, 1, 100) or 1
    if not id then return { success = false, message = "Cet item n'est pas valide." } end

    local row = MiscB.Single("SELECT * FROM job_equipment_items WHERE id = ? LIMIT 1", { id })
    if not row then return { success = false, message = "Item introuvable." } end

    local equipment = equipments[row.equipment_id]
    if not equipment or not playerInArmory(xPlayer, equipment) then
        return { success = false, message = "Acces refuse." }
    end
    if (tonumber(row.min_grade) or 0) > MiscB.GradeLevel(xPlayer) then
        return { success = false, message = "Grade insuffisant." }
    end

    local available = (tonumber(row.max_stock) or 0) - (tonumber(row.current_out) or 0)
    if available < qty then return { success = false, message = "Stock insuffisant." } end

    local item = xPlayer.getInventoryItem(row.item_name)
    local count = type(item) == "table" and (tonumber(item.count) or 0) or 0
    local maxPer = tonumber(row.max_per_player) or 1
    if count + qty > maxPer then
        return { success = false, message = "Quantite maximale atteinte." }
    end
    if not xPlayer.canCarryItem(row.item_name, qty) then
        return { success = false, message = "Inventaire plein." }
    end

    xPlayer.addInventoryItem(row.item_name, qty)
    MiscB.Update("UPDATE job_equipment_items SET current_out = current_out + ? WHERE id = ?", { qty, id })
    logEquipment(row.equipment_id, xPlayer, row.item_name, "take", qty)

    return { success = true, message = "Materiel recupere." }
end)

MiscB.Cb("core:jobEquipment:returnItem", function(source, itemId, quantity)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return { success = false, message = "Joueur introuvable." } end

    local id = MiscB.ToInt(itemId, 1)
    local qty = MiscB.ToInt(quantity, 1, 100) or 1
    if not id then return { success = false, message = "Cet item n'est pas valide." } end

    local row = MiscB.Single("SELECT * FROM job_equipment_items WHERE id = ? LIMIT 1", { id })
    if not row then return { success = false, message = "Item introuvable." } end

    if not xPlayer.haveItem(row.item_name, qty) then
        return { success = false, message = "Vous n'avez pas cet item." }
    end
    if not xPlayer.removeInventoryItem(row.item_name, qty) then
        return { success = false, message = "Impossible de rendre l'item." }
    end

    MiscB.Update("UPDATE job_equipment_items SET current_out = GREATEST(0, current_out - ?) WHERE id = ?", { qty, id })
    logEquipment(row.equipment_id, xPlayer, row.item_name, "return", qty)

    return { success = true, message = "Materiel rendu." }
end)

MiscB.Cb("core:jobEquipment:getLogs", function(source, equipmentId, limit)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer or not MiscB.IsBoss(xPlayer) then return {} end

    local id = MiscB.ToInt(equipmentId, 1)
    if not id then return {} end
    local max = MiscB.ToInt(limit, 1, 200) or 50

    return MiscB.Query(
        "SELECT * FROM job_equipment_logs WHERE equipment_id = ? ORDER BY id DESC LIMIT " .. max,
        { id }
    )
end)

local policeGarages = {}

local function loadPoliceGarages()
    policeGarages = {}
    local rows = MiscB.Query("SELECT * FROM police_garages", {})
    for i = 1, #rows do
        local row = rows[i]
        policeGarages[row.id] = {
            id = row.id,
            name = row.name,
            job = row.job,
            position = VFW.DB.Decode(row.position, {}),
            spawnPositions = VFW.DB.Decode(row.spawn_positions, {}),
            despawnPosition = VFW.DB.Decode(row.despawn_position, {}),
            vehicles = VFW.DB.Decode(row.vehicles, {}),
            pedModel = row.ped_model,
        }
    end
end

local function garagesForJob(jobName)
    local out = {}
    for id, garage in pairs(policeGarages) do
        if garage.job == jobName then out[id] = garage end
    end
    return out
end

CreateThread(function()
    local tries = 0
    while not VFW.Ready and tries < 300 do
        Wait(100)
        tries = tries + 1
    end
    Wait(4000)
    loadPoliceGarages()
end)

AddEventHandler("vfw:playerLoaded", function(source, xPlayer)
    CreateThread(function()
        Wait(5000)
        local job = MiscB.JobName(xPlayer)
        if not job then return end
        TriggerClientEvent("policeGarage:load", source, garagesForJob(job))
    end)
end)

--- Staff du builder « Garage métier avec restriction » (menu admin).
local function garageBuilder(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    if xPlayer.hasPermission("manage_garages")
        or xPlayer.hasPermission("staff")
        or xPlayer.hasPermission("admin")
        or xPlayer.hasPermission("dev") then
        return xPlayer
    end
    return nil
end

--- Accès véhicule : allowedGrades (nouveau) ou minGrade (ancien).
local function canTakeGarageVehicle(xPlayer, entry)
    if type(entry) ~= "table" then return true end
    local grade = MiscB.GradeLevel(xPlayer)
    local allowed = entry.allowedGrades
    if type(allowed) == "table" and next(allowed) then
        return allowed[tostring(grade)] == true or allowed[grade] == true
    end
    local minGrade = tonumber(entry.minGrade or entry.grade) or 0
    return grade >= minGrade
end

local function findGarageVehicleEntry(garage, model)
    local list = type(garage.vehicles) == "table" and garage.vehicles or {}
    for i = 1, #list do
        local entry = list[i]
        local entryModel = type(entry) == "table" and entry.model or entry
        if entryModel == model then return entry end
    end
    return nil
end

-- Le client staff appelle ces deux callbacks au chargement du menu. Sans eux,
-- TriggerServerCallback attend ~15s puis renvoie nil → « ne charge pas correctement ».
MiscB.Cb("policeGarage:getAll", function(source)
    if not garageBuilder(source) then return {} end
    return policeGarages
end)

MiscB.Cb("policeGarage:getPoliceJobs", function(source)
    if not garageBuilder(source) then return {} end
    -- Garage métier : tous les jobs (pas seulement police), comme les armureries job.
    local rows = MiscB.Query("SELECT `name`, `label` FROM `jobs` ORDER BY `label` ASC", {})
    local out = {}
    for i = 1, #rows do
        out[#out + 1] = { name = rows[i].name, label = rows[i].label or rows[i].name }
    end
    return out
end)

-- Sous-menu grades du garage + builder crafting légal (même format { grade, label }).
MiscB.Cb("legalBuilder:getJobGrades", function(source, jobName)
    -- Servi aussi au builder des stations de craft légal : son droit propre suffit.
    if not garageBuilder(source) then
        local xPlayer = VFW.GetPlayerFromId(source)
        if not (xPlayer and xPlayer.hasPermission("builder_legal_craft")) then return {} end
    end

    local name = MiscB.Str(jobName, 64)
    if not name then return {} end

    local rows = MiscB.Query(
        "SELECT `grade`, `label` FROM `job_grades` WHERE `job_name` = ? ORDER BY `grade` ASC",
        { name }
    )
    local out = {}
    for i = 1, #rows do
        local grade = MiscB.ToInt(rows[i].grade, 0, 100)
        if grade then
            out[#out + 1] = { grade = grade, label = rows[i].label or ("Grade " .. grade) }
        end
    end
    return out
end)

MiscB.Cb("policeGarage:getForJob", function(source, jobName)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return {} end

    local job = MiscB.Str(jobName, 64) or MiscB.JobName(xPlayer)
    if job ~= MiscB.JobName(xPlayer) and not xPlayer.hasPermission("staff") then
        job = MiscB.JobName(xPlayer)
    end
    if not job then return {} end
    return garagesForJob(job)
end)

MiscB.Cb("policeGarage:validateSpawn", function(source, garageId, vehicleModel)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return false end

    local id = MiscB.ToInt(garageId, 1)
    local garage = id and policeGarages[id] or nil
    if not garage then return false end
    if garage.job ~= MiscB.JobName(xPlayer) then return false end

    local model = MiscB.Str(vehicleModel, 64)
    if not model then return false end

    local entry = findGarageVehicleEntry(garage, model)
    if not entry then return false end
    return canTakeGarageVehicle(xPlayer, entry)
end)

RegisterNetEvent("policeGarage:spawnVehicle", function(vehicleModel, garageId, sp, vehicleType)
    local source = source
    local model = MiscB.Str(vehicleModel, 64)
    local id = MiscB.ToInt(garageId, 1)
    if not model or not id or type(sp) ~= "table" then return end
    if not MiscB.Rate(source, "pgspawn", 2000) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    local garage = policeGarages[id]
    if not xPlayer or not garage then
        TriggerClientEvent("policeGarage:spawnFailed", source, "Garage introuvable.")
        return
    end
    if garage.job ~= MiscB.JobName(xPlayer) then
        TriggerClientEvent("policeGarage:spawnFailed", source, "Acces refuse.")
        return
    end

    local entry = findGarageVehicleEntry(garage, model)
    if not entry or not canTakeGarageVehicle(xPlayer, entry) then
        TriggerClientEvent("policeGarage:spawnFailed", source, "Grade insuffisant pour ce vehicule.")
        return
    end

    local coords = {
        x = MiscB.ToNum(sp.x, 0.0),
        y = MiscB.ToNum(sp.y, 0.0),
        z = MiscB.ToNum(sp.z, 0.0),
    }
    local heading = MiscB.ToNum(sp.w or sp.h or sp.heading, 0.0)

    local vehicle, netId
    if VFW.Vehicles and VFW.Vehicles.Spawn then
        vehicle, netId = VFW.Vehicles.Spawn(source, model, coords, heading, {})
    end

    if not vehicle or not netId then
        TriggerClientEvent("policeGarage:spawnFailed", source, "Impossible de faire spawner le vehicule.")
        return
    end

    local ped = GetPlayerPed(source)
    if ped and ped ~= 0 then
        SetPedIntoVehicle(ped, vehicle, -1)
    end

    local spawnedPlate = GetVehicleNumberPlateText(vehicle)
    if type(spawnedPlate) == "string" then
        spawnedPlate = trimPlate(spawnedPlate)
        if spawnedPlate ~= "" then
            grantTemporaryKey(source, xPlayer, "job", spawnedPlate)
        end
    end

    TriggerClientEvent("policeGarage:spawnSuccess", source, netId)
end)

local function garageStaff(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    if MiscB.IsBoss(xPlayer) or xPlayer.hasPermission("staff") or xPlayer.hasPermission("admin") then
        return xPlayer
    end
    return nil
end

--- Un garage métier doit avoir sa position et AU MOINS UN point de spawn valide, sinon aucun véhicule ne peut sortir.
local function policeGarageProblem(garage)
    local pos = garage.position
    if type(pos) ~= "table" or tonumber(pos.x) == nil or tonumber(pos.y) == nil or tonumber(pos.z) == nil then
        return "Position du garage non définie."
    end
    local ok = false
    if type(garage.spawnPositions) == "table" then
        for i = 1, #garage.spawnPositions do
            local sp = garage.spawnPositions[i]
            if type(sp) == "table" and tonumber(sp.x) and tonumber(sp.y) and tonumber(sp.z) then ok = true break end
        end
    end
    if not ok then return "Il faut définir au moins un point de spawn pour les véhicules (sans lui, aucun véhicule ne peut sortir)." end
    return nil
end

RegisterNetEvent("policeGarage:create", function(garage)
    local source = source
    if type(garage) ~= "table" then return end

    local xPlayer = garageStaff(source)
    if not xPlayer then return end

    local name = MiscB.Str(garage.name, 64)
    local job = MiscB.Str(garage.job, 64) or MiscB.JobName(xPlayer)
    if not name or not job then return end

    local problem = policeGarageProblem(garage)
    if problem then
        MiscB.Notify(source, problem, "ROUGE")
        return
    end

    local id = MiscB.Insert([[
        INSERT INTO police_garages (name, job, position, spawn_positions, despawn_position, vehicles, ped_model)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ]], {
        name, job,
        VFW.DB.Encode(garage.position or {}),
        VFW.DB.Encode(garage.spawnPositions or {}),
        VFW.DB.Encode(garage.despawnPosition or {}),
        VFW.DB.Encode(garage.vehicles or {}),
        MiscB.Str(garage.pedModel, 64) or "s_m_y_cop_01",
    })
    if not id then return end

    loadPoliceGarages()
    local created = policeGarages[id]
    local receivers = MiscB.PlayersWithJobs(job)
    for i = 1, #receivers do
        TriggerClientEvent("policeGarage:added", receivers[i].source, created)
    end
end)

RegisterNetEvent("policeGarage:update", function(garageId, garage)
    local source = source
    local id = MiscB.ToInt(garageId, 1)
    if not id or type(garage) ~= "table" then return end

    local xPlayer = garageStaff(source)
    if not xPlayer then return end
    if not policeGarages[id] then return end

    local problem = policeGarageProblem(garage)
    if problem then
        MiscB.Notify(source, problem, "ROUGE")
        return
    end

    MiscB.Update([[
        UPDATE police_garages SET name = ?, position = ?, spawn_positions = ?,
        despawn_position = ?, vehicles = ?, ped_model = ? WHERE id = ?
    ]], {
        MiscB.Str(garage.name, 64) or policeGarages[id].name,
        VFW.DB.Encode(garage.position or {}),
        VFW.DB.Encode(garage.spawnPositions or {}),
        VFW.DB.Encode(garage.despawnPosition or {}),
        VFW.DB.Encode(garage.vehicles or {}),
        MiscB.Str(garage.pedModel, 64) or "s_m_y_cop_01",
        id,
    })

    local job = policeGarages[id].job
    loadPoliceGarages()

    local receivers = MiscB.PlayersWithJobs(job)
    for i = 1, #receivers do
        TriggerClientEvent("policeGarage:updated", receivers[i].source, policeGarages[id])
    end
end)

RegisterNetEvent("policeGarage:delete", function(garageId)
    local source = source
    local id = MiscB.ToInt(garageId, 1)
    if not id then return end

    local xPlayer = garageStaff(source)
    if not xPlayer then return end

    local garage = policeGarages[id]
    if not garage then return end
    local job = garage.job

    MiscB.Update("DELETE FROM police_garages WHERE id = ?", { id })
    policeGarages[id] = nil

    local receivers = MiscB.PlayersWithJobs(job)
    for i = 1, #receivers do
        TriggerClientEvent("policeGarage:removed", receivers[i].source, id)
    end
end)

RegisterNetEvent("core:jobs:addChest", function(plate)
    local source = source
    if type(plate) ~= "string" or #plate > 12 then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local normalized = plate:gsub("^%s+", ""):gsub("%s+$", "")
    local chestId = "vehicle_" .. normalized

    MiscB.Update([[
        INSERT INTO chests (chest_id, label, max_weight, max_slots, items) VALUES (?, ?, 100000, 40, '[]')
        ON DUPLICATE KEY UPDATE label = VALUES(label)
    ]], { chestId, "Coffre " .. normalized })

    TriggerClientEvent("core:jobs:chestAdded", source, chestId, normalized)
end)

RegisterNetEvent("core:server:announceEntreprise:sendData", function(data)
    local source = source
    if type(data) ~= "table" then return end
    if not MiscB.Rate(source, "announce", 30000) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Patientez avant une nouvelle annonce." })
        return
    end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    if not MiscB.IsBoss(xPlayer) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Seul un patron peut publier une annonce." })
        return
    end

    local payload = {
        job = MiscB.JobName(xPlayer),
        jobLabel = type(xPlayer.job) == "table" and xPlayer.job.label or nil,
        author = MiscB.CharName(xPlayer),
        title = MiscB.Str(data.title, 96) or "",
        message = MiscB.Str(data.message or data.content, 1000) or "",
        image = MiscB.Str(data.image, 512),
        phone = MiscB.Str(data.phone, 32),
        at = os.time(),
    }

    if payload.message == "" then return end

    TriggerClientEvent("core:client:announceEntreprise:receiveData", -1, payload)
end)
