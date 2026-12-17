---@meta _
---@diagnostic disable: duplicate-doc-field

-- ============================================================
-- Context Menu Police - Menu dédié pour les jobs police
-- ============================================================

local POLICE_JOBS = PoliceJobsList
local LAW_ENFORCEMENT_JOBS = LawEnforcementJobsList
local ESCORT_JOBS = LawEnforcementJobsList

local function isPoliceJob()
    return VFW.PlayerData and VFW.PlayerData.job and POLICE_JOBS[VFW.PlayerData.job.name]
end

local function isLawEnforcementJob()
    return VFW.PlayerData and VFW.PlayerData.job and LAW_ENFORCEMENT_JOBS[VFW.PlayerData.job.name]
end

local function isOnDuty()
    return VFW.PlayerData and VFW.PlayerData.job and VFW.PlayerData.job.onDuty
end

local function canShowPedMenu(ped)
    if not isLawEnforcementJob() or not isOnDuty() then return false end
    if not DoesEntityExist(ped) or not IsPedAPlayer(ped) then return false end
    if ped == PlayerPedId() then return false end
    local targetId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    if targetId == GetPlayerServerId(PlayerId()) then return false end
    local dist = #(GetEntityCoords(PlayerPedId()) - GetEntityCoords(ped))
    return dist <= 2.75
end

local function canShowPoliceOnlyPedAction(ped)
    if not isPoliceJob() then return false end
    return canShowPedMenu(ped)
end

local function canShowVehMenu(vehicle)
    if not isPoliceJob() or not isOnDuty() then return false end
    if not DoesEntityExist(vehicle) then return false end
    local dist = #(GetEntityCoords(PlayerPedId()) - GetEntityCoords(vehicle))
    return dist <= 2.75
end

local function canShowEscortAction(ped)
    if not canShowPedMenu(ped) then return false end
    return ESCORT_JOBS[VFW.PlayerData.job.name] == true
end

-- ============================================================
-- Submenus
-- ============================================================
local pedSubmenu = VFW.ContextAddSubmenu("ped", ":police: Actions Police", canShowPedMenu, { color = { 30, 100, 220 } }, nil, { order = 1 })
local vehSubmenu = VFW.ContextAddSubmenu("vehicle", " Actions Police", canShowVehMenu, { color = { 30, 100, 220 } }, nil, { order = 1 })

-- ============================================================
-- Helpers
-- ============================================================
local function hasItem(itemName)
    if not VFW.PlayerData or not VFW.PlayerData.inventory then return false end
    for _, item in ipairs(VFW.PlayerData.inventory) do
        if item.name == itemName and item.count > 0 then return true end
    end
    return false
end

-- ============================================================
-- Boutons Ped
-- ============================================================

local function getPoliceImg()
    return VFW.CDN.Get("entreprise/" .. (VFW.PlayerData.job.name or "sasp") .. ".png")
end

local function policeNotif(subtitle, content)
    local jobLabel = (VFW.PlayerData and VFW.PlayerData.job and VFW.PlayerData.job.label) or "SASP"
   VFW.ShowNotification({ type = "JOB", title = jobLabel, subtitle = subtitle, image = getPoliceImg(), content = content })
end
VFW.ContextAddButton("ped", ":id: Vérifier l'identité", function(ped)
    if not canShowPoliceOnlyPedAction(ped) then return false end
    return hasItem("fingerprint_scanner")
end, function(ped)
    local targetServerId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    if not targetServerId then return end

    local isCuffed = TriggerServerCallback("vfw:faction:isPlayerCuffed", targetServerId)
    if not isCuffed then
        policeNotif("Lecteur d'empreinte", "La personne doit être menottée.")
        return
    end

    SendNUIMessage({
        action = "nui:fingerprintScanner:show",
        data = { targetServerId = targetServerId }
    })
    VFW.Nui.Focus(true, false)
end, {}, pedSubmenu)

VFW.ContextAddButton("ped", ":search: Fouiller", canShowPedMenu, function(ped)
    local targetServerId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    if not targetServerId then return end
    TriggerServerEvent("police:search", targetServerId)
end, {}, pedSubmenu)

VFW.ContextAddButton("ped", " Menotter / Démenotter", canShowPedMenu, function(ped)
    local targetServerId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    if not targetServerId then return end
    TriggerServerEvent("police:toggleHandcuff", targetServerId)
end, {}, pedSubmenu)

-- ============================================================
-- Amende - Popup NUI
-- ============================================================
local _fineProp = nil
local _fineAnimActive = false

local function startFineAnim()
    if _fineAnimActive then return end
    _fineAnimActive = true

    CreateThread(function()
        local ped = PlayerPedId()
        local dict = "amb@world_human_clipboard@male@idle_a"
       local anim = "idle_c"
       local propModel = `p_amb_clipboard_01`

        RequestAnimDict(dict)
        while not HasAnimDictLoaded(dict) do Wait(0) end
        RequestModel(propModel)
        while not HasModelLoaded(propModel) do Wait(0) end

        if not _fineAnimActive then
            SetModelAsNoLongerNeeded(propModel)
            RemoveAnimDict(dict)
            return
        end

        _fineProp = CreateObject(propModel, 0.0, 0.0, 0.0, false, true, false)
        AttachEntityToEntity(_fineProp, ped, GetPedBoneIndex(ped, 36029), 0.16, 0.08, 0.03, -130.0, -50.0, 0.0, true, true, false, true, 1, true)
        TaskPlayAnim(ped, dict, anim, 8.0, -8.0, -1, 49, 0.0, false, false, false)
        SetModelAsNoLongerNeeded(propModel)
    end)
end

local function stopFineAnim()
    if not _fineAnimActive then return end
    _fineAnimActive = false
    ClearPedTasksImmediately(PlayerPedId())
    if _fineProp and DoesEntityExist(_fineProp) then DeleteObject(_fineProp) end
    _fineProp = nil
end

local function openQuickFine(targetServerId)
    startFineAnim()
    SendNUIMessage({ action = "nui:quickFine:open", data = { targetServerId = targetServerId } })
    VFW.Nui.Focus(true, false)
end

RegisterNUICallback("quickFine:select", function(data, cb)
    cb({})
    VFW.Nui.Focus(false, false)
    stopFineAnim()
    if data.targetServerId and data.fineId then
        TriggerServerEvent("police:createFineFromMenu", data.targetServerId, data.fineId)
    end
end)

RegisterNUICallback("quickFine:close", function(_, cb)
    cb({})
    VFW.Nui.Focus(false, false)
    stopFineAnim()
end)

VFW.ContextAddButton("ped", ":money: Mettre une amende", canShowPoliceOnlyPedAction, function(ped)
    local targetServerId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    if not targetServerId then return end
    openQuickFine(targetServerId)
end, {}, pedSubmenu)

-- ============================================================
-- Points du permis : retrait lors d'un contrôle
-- ============================================================
-- Le serveur vérifie tout (forces de l'ordre en service, distance, barème) ; ce menu ne fait que proposer.
local pointsMenu = VUI:CreateMenu("Retrait de points", VFW.CDN.Get("banners/metier.png"), true)
local pointsTarget = nil   -- { id, info }

local function pointsWord(n)
    return n > 1 and "points" or "point"
end

local function applyPointsRemoval(infractionId, customPoints, customReason)
    if not pointsTarget then return end
    local res = TriggerServerCallback("dvm:points:remove", pointsTarget.id, infractionId, customPoints, customReason)
    if not res or not res.ok then
        policeNotif("Permis à points", (res and res.message) or "Le retrait n'a pas pu être fait.")
        return false
    end
    pointsMenu.close()
    if res.cancelled then
        policeNotif("Permis annulé", ("%s : -%d %s (%s). Solde nul, son permis de conduire est annulé."):format(res.name or "La personne", res.removed, pointsWord(res.removed), res.reason or ""))
    else
        policeNotif("Permis à points", ("%s : -%d %s (%s). Solde : %d / %d."):format(res.name or "La personne", res.removed, pointsWord(res.removed), res.reason or "", res.points, res.max))
    end
    pointsTarget = nil
end

pointsMenu.OnOpen(function()
    if pointsMenu.ClearItems then pointsMenu.ClearItems() end
    local info = pointsTarget and pointsTarget.info
    if not info then return end

    pointsMenu.Separator(info.name or "Conducteur", nil, ("%d / %d"):format(info.points or 0, info.max or 12), info.probation and "probatoire" or nil)
    pointsMenu.Separator("Permis : " .. table.concat(info.licenses or {}, ", "))

    for _, inf in ipairs(info.infractions or {}) do
        local willCancel = (info.points or 0) - inf.points <= 0
        pointsMenu.Button(inf.label, willCancel and "Retire tous ses points : le permis sera annulé" or ("Retire %d %s"):format(inf.points, pointsWord(inf.points)), "-" .. inf.points, nil, false, function()
            return applyPointsRemoval(inf.id)
        end)
    end

    pointsMenu.Button("Autre infraction", "Nombre de points (1 à 6) et motif à saisir", nil, "chevron", false, function()
        local n = tonumber(VFW.Nui.KeyboardInput(true, "Nombre de points à retirer (1 à 6)", "", 1))
        if not n or n < 1 or n > 6 then
            policeNotif("Permis à points", "Entrez un nombre de points entre 1 et 6.")
            return false
        end
        local reason = VFW.Nui.KeyboardInput(true, "Motif de l'infraction", "", 120)
        if type(reason) ~= "string" or reason:gsub("%s", "") == "" then
            policeNotif("Permis à points", "Indiquez le motif de l'infraction.")
            return false
        end
        return applyPointsRemoval(nil, math.floor(n), reason)
    end)
end)

VFW.ContextAddButton("ped", ":id: Retirer des points (permis)", canShowPedMenu, function(ped)
    local targetServerId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    if not targetServerId then return end

    local info = TriggerServerCallback("dvm:points:inspect", targetServerId)
    if not info or not info.ok then
        policeNotif("Permis à points", (info and info.message) or "Impossible de consulter le permis.")
        return
    end
    if not info.hasLicense then
        policeNotif("Permis à points", ("%s n'a pas de permis de conduire."):format(info.name or "Cette personne"))
        return
    end

    pointsTarget = { id = targetServerId, info = info }
    -- le menu contextuel vient de se fermer : VUI refuse une ouverture pendant ~400 ms après une fermeture
    CreateThread(function()
        for _ = 1, 4 do
            if pointsMenu.opened then return end
            pointsMenu.open()
            Wait(150)
            if pointsMenu.opened then return end
            Wait(300)
        end
    end)
end, {}, pedSubmenu)

-- Event pour ouvrir le menu amende depuis un autre script (menu métier etc.)
AddEventHandler("police:openFineMenu", function(targetServerId)
    openQuickFine(targetServerId)
end)

VFW.ContextAddButton("ped", " Escorter", canShowEscortAction, function(ped)
    local serverId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    TriggerServerEvent("police:escort", serverId)
end, {}, pedSubmenu)

VFW.ContextAddButton("ped", ":car: Mettre dans le véhicule", function(ped)
    if not canShowPedMenu(ped) then return false end
    if not ESCORT_JOBS[VFW.PlayerData.job.name] then return false end
    return IsEntityAttachedToEntity(ped, PlayerPedId())
end, function(ped)
    local serverId = GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped))
    if not serverId then return end
    local vehicle = GetVehiclePedIsIn(PlayerPedId(), false)
    if vehicle == 0 then
        vehicle = GetClosestVehicle(GetEntityCoords(PlayerPedId()), 5.0, 0, 71)
    end
    if not vehicle or vehicle == 0 then
        VFW.ShowNotification({ type = "ROUGE", content = "Aucun véhicule à proximité." })
        return
    end
    local netId = VehToNet(vehicle)
    TriggerServerEvent("police:putInVehicle", serverId, netId)
end, {}, pedSubmenu)

-- ============================================================
-- Bouton Relâcher l'escorte (sur soi-même)
-- ============================================================
local function isSelfPed(ped)
    if not DoesEntityExist(ped) or not IsPedAPlayer(ped) then return false end
    return GetPlayerServerId(NetworkGetPlayerIndexFromPed(ped)) == GetPlayerServerId(PlayerId())
end

local function canShowEscortRelease(ped)
    if not isLawEnforcementJob() or not isOnDuty() then return false end
    if not ESCORT_JOBS[VFW.PlayerData.job.name] then return false end
    if not isSelfPed(ped) then return false end
    return TriggerServerCallback("police:isEscortingSomeone")
end

VFW.ContextAddButton("ped", " Relâcher l'escorte", canShowEscortRelease, function()
    TriggerServerEvent("police:stopEscort")
end)

-- ============================================================
-- Boutons Véhicule
-- ============================================================
VFW.ContextAddButton("vehicle", ":unlock: Crocheter", canShowVehMenu, function(vehicle)
    VFW.Jobs.HookVehicle(vehicle)
end, {}, vehSubmenu)

VFW.ContextAddButton("vehicle", ":search: Inspecter", canShowVehMenu, function(vehicle)
    local plate = VFW.Game.GetPlate(vehicle)
    VFW.Nui.policePanel(true)
    SendNUIMessage({ action = "nui:PolicePanel:searchPlate", data = plate or "" })
end, {}, vehSubmenu)



VFW.ContextAddButton("vehicle", ":wrench: Retirer le sabot", function(vehicle)
    if not canShowVehMenu(vehicle) then return false end
    return Entity(vehicle).state.hasBoot == true
end, function(vehicle)
    VehicleUnbootAction(vehicle)
end, {}, vehSubmenu)

VFW.ContextAddButton("vehicle", ":car: Fourrière", canShowVehMenu, function(vehicle)
    VFW.Jobs.SetVehicleInFourriere(vehicle)
end, { color = { 220, 60, 60 } }, vehSubmenu)
