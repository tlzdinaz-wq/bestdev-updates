---@meta _
---@diagnostic disable: duplicate-doc-field

local POLICE_IMG = VFW.CDN.Get("entreprise/%s.png")

local isPanelOpen = false
local isPanelMinimized = false
local tabletProp = nil
local tabletAnimActive = false

local TABLET_DICT = "amb@code_human_in_bus_passenger_idles@female@tablet@idle_a"
local TABLET_ANIM = "idle_a"
local TABLET_PROP = "prop_cs_tablet"
local TABLET_HASH = joaat(TABLET_PROP)

local function StartTabletAnim()
    local ped = PlayerPedId()

    RequestAnimDict(TABLET_DICT)
    local timeout = GetGameTimer() + 5000
    while not HasAnimDictLoaded(TABLET_DICT) and GetGameTimer() < timeout do Wait(10) end

    RequestModel(TABLET_HASH)
    timeout = GetGameTimer() + 5000
    while not HasModelLoaded(TABLET_HASH) and GetGameTimer() < timeout do Wait(10) end

    if tabletProp and DoesEntityExist(tabletProp) then
        DeleteEntity(tabletProp)
        tabletProp = nil
    end

    if not HasModelLoaded(TABLET_HASH) then
        tabletAnimActive = false
        return
    end

    local coords = GetEntityCoords(ped)
    tabletProp = CreateObject(TABLET_HASH, coords.x, coords.y, coords.z + 0.2, false, false, false)
    if not tabletProp or tabletProp == 0 then
        SetModelAsNoLongerNeeded(TABLET_HASH)
        return
    end

    SetEntityCollision(tabletProp, false, false)
    SetEntityCompletelyDisableCollision(tabletProp, false, false)
    SetEntityAsMissionEntity(tabletProp, true, true)
    -- Offsets issus de l'emote "tablet2" (sinon la tablette est invisible / de profil)
    AttachEntityToEntity(
        tabletProp, ped, GetPedBoneIndex(ped, 28422),
        -0.05, 0.0, 0.0,
        0.0, -90.0, 0.0,
        true, true, false, true, 1, true
    )
    SetModelAsNoLongerNeeded(TABLET_HASH)

    TaskPlayAnim(ped, TABLET_DICT, TABLET_ANIM, 3.0, 3.0, -1, 49, 0, false, false, false)
    tabletAnimActive = true
end

local function StopTabletAnim()
    tabletAnimActive = false
    local ped = PlayerPedId()
    ClearPedTasks(ped)
    if tabletProp and DoesEntityExist(tabletProp) then
        DeleteEntity(tabletProp)
        tabletProp = nil
    end
end

-- Cleanup prop si la resource restart
AddEventHandler("onResourceStop", function(resource)
    if resource ~= GetCurrentResourceName() then return end
    StopTabletAnim()
end)

local function hasMdtItem()
    if not VFW.PlayerData or not VFW.PlayerData.inventory then
        return false
    end
    for i = 1, #VFW.PlayerData.inventory do
        local entry = VFW.PlayerData.inventory[i]
        if entry and entry.name == "mdt" and (tonumber(entry.count) or 0) > 0 then
            return true
        end
    end
    return false
end

local function notifyMdt(content)
    local jobName = (VFW.PlayerData and VFW.PlayerData.job and VFW.PlayerData.job.name) or "sasp"
    VFW.ShowNotification({
        type = "JOB",
        title = jobName,
        subtitle = "MDT",
        image = VFW.CDN.Get("entreprise/" .. jobName .. ".png"),
        content = content,
    })
end

--- Gate: law enforcement + on duty + MDT item in inventory.
function CanOpenPoliceMdt(silent)
    if not VFW.PlayerData or not VFW.PlayerData.job then
        return false
    end
    if not IsLawEnforcementJob(VFW.PlayerData.job.name) then
        if not silent then notifyMdt("Accès réservé aux forces de l'ordre") end
        return false
    end
    if not VFW.PlayerData.job.onDuty then
        if not silent then notifyMdt("Vous devez être en service") end
        return false
    end
    if not hasMdtItem() then
        if not silent then notifyMdt("Vous devez avoir un MDT sur vous") end
        return false
    end
    return true
end

--- Open Police Panel (MDT) — Apple UI
VFW.Nui.policePanel = function(visible)
    if visible then
        if not isPanelOpen and not CanOpenPoliceMdt(false) then
            return
        end

        -- L'inventaire est au-dessus (z-index max) : le fermer sinon le MDT est invisible
        if VFW.CloseInventory then
            pcall(VFW.CloseInventory)
            Wait(50)
        end

        local playerPermissions = TriggerServerCallback("police:getPlayerPermissions") or {}

        if not VFW.PlayerData or not VFW.PlayerData.job then return end

        local playerName = (VFW.PlayerData.firstName or "") .. " " .. (VFW.PlayerData.lastName or "")
        local playerGrade = VFW.PlayerData.job.grade_label or VFW.PlayerData.job.grade

        local isBoss = VFW.PlayerData.job.grade_is_boss or (tonumber(VFW.PlayerData.job.grade) or 0) >= 98
        local canManagePatrols = playerPermissions.manage_patrols == true
        local playerGradeLevel = tonumber(VFW.PlayerData.job.grade) or 0

        local mugshot = TriggerServerCallback("vfw:server:getMugshot")
        if not mugshot or mugshot == "" then
            mugshot = VFW.PlayerData.mugshot or ""
        end

        local payload = {
            job = VFW.PlayerData.job.name,
            jobLabel = VFW.PlayerData.job.label or VFW.PlayerData.job.name,
            playerGrade = playerGrade,
            playerGradeLevel = playerGradeLevel,
            playerName = playerName,
            playerMugshot = mugshot,
            permissions = playerPermissions,
            isBoss = isBoss,
            canManagePatrols = canManagePatrols,
            logo = POLICE_IMG:format(VFW.PlayerData.job.name),
        }

        -- Nouvelle tablette Apple uniquement (ancienne PolicePanel désactivée)
        SendNUIMessage({ action = "nui:PolicePanel:visible", data = false })
        SendNUIMessage({ action = "mdtApple:data", data = payload })
        SendNUIMessage({ action = "mdtApple:open", data = payload })
        -- Re-send après focus NUI (CEF rate parfois le 1er message)
        CreateThread(function()
            Wait(150)
            if isPanelOpen then
                SendNUIMessage({ action = "mdtApple:open", data = payload })
            end
        end)
    else
        SendNUIMessage({ action = "mdtApple:close" })
        SendNUIMessage({ action = "nui:PolicePanel:visible", data = false })
    end

    VFW.Nui.Focus(visible)
    isPanelOpen = visible
    if VFW.DisableEscapeMenu then
        VFW.DisableEscapeMenu(visible)
    end

    -- Immediate prop/anim cleanup on close
    if not visible then
        isPanelMinimized = false
        StopTabletAnim()
        if VFW.DisableEscapeMenu then
            VFW.DisableEscapeMenu(false)
        end
    end

    if visible then
        -- Boucle : contrôles NUI + restore tablette cachée (G)
        CreateThread(function()
            while isPanelOpen do
                if isPanelMinimized then
                    Wait(0)
                    if VFW.ShowHelpNotification then
                        VFW.ShowHelpNotification("~INPUT_DETONATE~ Réafficher la tablette")
                    end
                    if IsControlJustPressed(0, 47) then -- G
                        isPanelMinimized = false
                        VFW.Nui.Focus(true)
                        StartTabletAnim()
                        SendNUIMessage({ action = "mdtApple:restore", data = {} })
                        SendNUIMessage({ action = "nui:PolicePanel:visible", data = false })
                    end
                else
                    Wait(0)
                    DisableControlAction(0, 245, true) -- T (chat)
                    DisableControlAction(0, 200, true) -- ESC pause
                    DisableControlAction(0, 322, true) -- ESC
                    if IsDisabledControlJustPressed(0, 200) or IsDisabledControlJustPressed(0, 322) then
                        VFW.Nui.policePanel(false)
                        isPanelOpen = false
                        isPanelMinimized = false
                    end
                end
            end
        end)

        -- Tablet prop + animation
        CreateThread(function()
            if not isPanelOpen then return end
            StartTabletAnim()

            -- Boucle de refresh anim (uniquement quand pas minimise)
            while isPanelOpen do
                if tabletAnimActive and not isPanelMinimized then
                    if not IsEntityPlayingAnim(PlayerPedId(), TABLET_DICT, TABLET_ANIM, 3) then
                        TaskPlayAnim(PlayerPedId(), TABLET_DICT, TABLET_ANIM, 8.0, -8.0, -1, 49, 0, false, false, false)
                    end
                end
                Wait(500)
            end

            StopTabletAnim()
        end)
    end
end

function OpenPolicePanel()
    if not CanOpenPoliceMdt(false) then
        return
    end
    VFW.Nui.policePanel(true)
end

RegisterNetEvent("police:useMdt", function()
    OpenPolicePanel()
end)

RegisterCommand("mdt", function()
    if isPanelOpen then
        VFW.Nui.policePanel(false)
        isPanelOpen = false
        isPanelMinimized = false
        return
    end
    OpenPolicePanel()
end, false)

RegisterNuiCallback("nui:closePolicePanel", function(_, cb)
    VFW.Nui.policePanel(false)
    isPanelOpen = false
    isPanelMinimized = false
    cb("ok")
end)

RegisterNuiCallback("mdtApple:close", function(_, cb)
    VFW.Nui.policePanel(false)
    isPanelOpen = false
    isPanelMinimized = false
    cb("ok")
end)

-- Minimiser la tablette (retire le prop + anim)
RegisterNuiCallback("nui:PolicePanel:minimize", function(_, cb)
    if isPanelOpen and not isPanelMinimized then
        isPanelMinimized = true
        VFW.Nui.Focus(false)
        StopTabletAnim()
        SendNUIMessage({ action = "mdtApple:minimized", data = {} })
        SendNUIMessage({ action = "nui:PolicePanel:visible", data = false })
    end
    cb("ok")
end)

RegisterNuiCallback("mdtApple:minimize", function(_, cb)
    if isPanelOpen and not isPanelMinimized then
        isPanelMinimized = true
        VFW.Nui.Focus(false)
        StopTabletAnim()
        SendNUIMessage({ action = "mdtApple:minimized", data = {} })
    end
    cb("ok")
end)

-- Helper function to ensure data is decoded from JSON if needed
local function ensureDecoded(data)
    if data == nil or data == json.null then
        return nil
    end

    if type(data) == "string" then
        if string.sub(data, 1, 1) == "{" or string.sub(data, 1, 1) == "[" then
            local success, decoded = pcall(json.decode, data)
            if success then
                return decoded
            else
                return data
            end
        else
            return data
        end
    end

    return data
end

-- NUI Callbacks for police data
RegisterNuiCallback("police:getAllCitizens", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getAllCitizens", data or {})
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:searchCitizens", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:searchCitizens", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:searchVehicles", function(data, cb)
    data = ensureDecoded(data)
    local ok, response = pcall(TriggerServerCallback, "police:searchVehicles", data)
    if not ok or not response then
        cb({})
        return
    end

    for _, v in ipairs(response) do
        local hash = type(v.model) == "number" and v.model or joaat(tostring(v.model))
        local make = GetMakeNameFromVehicleModel(hash) or ""
        local name = GetLabelText(GetDisplayNameFromVehicleModel(hash)) or ""
        if make ~= "" and make ~= "NULL" and name ~= "" and name ~= "NULL" then
            v.model = make .. " " .. name
        elseif name ~= "" and name ~= "NULL" then
            v.model = name
        else
            v.model = "Inconnu"
        end
    end

    cb(response)
end)

RegisterNuiCallback("police:getCitizenProfile", function(data, cb)
    data = ensureDecoded(data)
    local ok, response = pcall(TriggerServerCallback, "police:getCitizenProfile", data)
    if not ok or not response then
        cb({})
        return
    end

    if response.vehicles then
        for _, v in ipairs(response.vehicles) do
            local hash = type(v.model) == "number" and v.model or joaat(tostring(v.model))
            local make = GetMakeNameFromVehicleModel(hash) or ""
            local name = GetLabelText(GetDisplayNameFromVehicleModel(hash)) or ""
            if make ~= "" and make ~= "NULL" and name ~= "" and name ~= "NULL" then
                v.model = make .. " " .. name
            elseif name ~= "" and name ~= "NULL" then
                v.model = name
            else
                v.model = "Inconnu"
            end
        end
    end

    cb(response)
end)

RegisterNuiCallback("police:getAuthoredCounts", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getAuthoredCounts", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getAuthoredRecords", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getAuthoredRecords", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getOfficers", function(data, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getOfficers")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

-- Bracelet tracking
local braceletBlipsActive = false

RegisterNuiCallback("police:getBraceletPlayers", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getBraceletPlayers", data)
        if response then
            for _, player in ipairs(response) do
                if player.online ~= false then
                    local streetHash, crossingHash = GetStreetNameAtCoord(player.x, player.y, player.z)
                    local street = GetStreetNameFromHashKey(streetHash)
                    local crossing = crossingHash ~= 0 and GetStreetNameFromHashKey(crossingHash) or nil
                    player.zone = crossing and (street .. " / " .. crossing) or street
                end
            end
        end
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("prison:getPrisoners", function(_, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getPrisoners")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("prison:release", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        if data and data.targetId then
            TriggerServerEvent("police:releasePrisoner", data.targetId)
        end
        cb("ok")
    end)
    if not ok then cb("error") end
end)

RegisterNuiCallback("prison:reduceSentence", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        if data and data.targetId and data.minutes then
            TriggerServerEvent("police:reduceSentence", data.targetId, data.minutes)
        end
        cb("ok")
    end)
    if not ok then cb("error") end
end)

RegisterNuiCallback("police:toggleBraceletBlips", function(data, cb)
    braceletBlipsActive = not braceletBlipsActive
    TriggerServerEvent("core:jobs:activeBlips", braceletBlipsActive)
    cb({ active = braceletBlipsActive })
end)

RegisterNuiCallback("police:ensureBraceletBlips", function(data, cb)
    data = ensureDecoded(data) or {}
    local want = data.active ~= false
    if want and not braceletBlipsActive then
        braceletBlipsActive = true
        TriggerServerEvent("core:jobs:activeBlips", true)
    end
    cb({ active = braceletBlipsActive })
end)

RegisterNuiCallback("police:mdt:setBracelet", function(data, cb)
    data = ensureDecoded(data) or {}
    local ok, response = pcall(TriggerServerCallback, "police:mdt:setBracelet", data)
    cb((ok and response) or { success = false, message = "Erreur serveur." })
end)

RegisterNuiCallback("police:braceletShock", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:braceletShock", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:braceletMessage", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:braceletMessage", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

-- MDT record reading callbacks
RegisterNuiCallback("police:getCitizenTrafficTickets", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenTrafficTickets", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getCitizenArrestReports", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenArrestReports", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getCitizenCriminalRecords", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenCriminalRecords", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getCasier", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCasier", data)
        cb(response or { success = false, records = {}, summary = {} })
    end)
    if not ok then cb({ success = false, records = {}, summary = {} }) end
end)

RegisterNuiCallback("police:setCasierStatus", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:setCasierStatus", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getCitizenComplaints", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenComplaints", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getCitizenDepositions", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenDepositions", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

-- MDT record creation callbacks
RegisterNuiCallback("police:createTrafficTicket", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createTrafficTicket", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:createArrestReport", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createArrestReport", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getArrest", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getArrest", data)
        cb(response or { success = false, records = {}, summary = {} })
    end)
    if not ok then cb({ success = false, records = {}, summary = {} }) end
end)

RegisterNuiCallback("police:setArrestStatus", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:setArrestStatus", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getComplaint", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getComplaint", data)
        cb(response or { success = false, records = {}, summary = {} })
    end)
    if not ok then cb({ success = false, records = {}, summary = {} }) end
end)

RegisterNuiCallback("police:setComplaintStatus", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:setComplaintStatus", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:createCriminalRecord", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createCriminalRecord", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:createCriminalRecordBatch", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createCriminalRecordBatch", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:createComplaint", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createComplaint", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:createDeposition", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createDeposition", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getDeposition", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getDeposition", data)
        cb(response or { success = false, records = {}, summary = {} })
    end)
    if not ok then cb({ success = false, records = {}, summary = {} }) end
end)

RegisterNuiCallback("police:setDepositionStatus", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:setDepositionStatus", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getWarrantBoard", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getWarrantBoard", data)
        cb(response or { success = false, warrants = {}, summary = {} })
    end)
    if not ok then cb({ success = false, warrants = {}, summary = {} }) end
end)

RegisterNuiCallback("police:editWarrant", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:editWarrant", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getCodePenal", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCodePenal", data)
        cb(response or { success = false, items = {}, categories = {}, canEdit = false })
    end)
    if not ok then cb({ success = false, items = {}, categories = {}, canEdit = false }) end
end)

RegisterNuiCallback("police:addCodePenal", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:addCodePenal", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:updateCodePenal", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:updateCodePenal", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:deleteCodePenal", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:deleteCodePenal", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

-- Intervention reports callbacks
RegisterNuiCallback("police:getCitizenInterventionReports", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenInterventionReports", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getIntervention", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getIntervention", data)
        cb(response or { success = false, records = {}, summary = {} })
    end)
    if not ok then cb({ success = false, records = {}, summary = {} }) end
end)

RegisterNuiCallback("police:setInterventionStatus", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:setInterventionStatus", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:createInterventionReport", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createInterventionReport", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

-- Seizure reports callbacks
RegisterNuiCallback("police:getCitizenSeizureReports", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenSeizureReports", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:createSeizureReport", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createSeizureReport", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:resolveMatricule", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:resolveMatricule", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:searchItems", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:searchItems", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

-- Warrants callbacks
RegisterNuiCallback("police:getWarrants", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getWarrants", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:createWarrant", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createWarrant", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:updateWarrantStatus", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:updateWarrantStatus", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getMagistrates", function(_, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getMagistrates")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

-- Fines callbacks
RegisterNuiCallback("police:getFineTypes", function(data, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getFineTypes")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getCitizenFines", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getCitizenFines", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:createFine", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:createFine", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:getDossiers", function(_, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getDossiers")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getDossierDetail", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:getDossierDetail", data)
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:getDcpQuota", function(_, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getDcpQuota")
        cb(response or { allowed = false, remaining = 0 })
    end)
    if not ok then cb({ allowed = false, remaining = 0 }) end
end)

RegisterNuiCallback("police:deleteRecord", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:deleteRecord", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:editRecord", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:editRecord", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:cancelFine", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:cancelFine", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:togglePPA", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:togglePPA", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

-- Dashboard callbacks
RegisterNuiCallback("police:getDashboard", function(_, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getDashboard")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("police:addWantedVehicle", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:addWantedVehicle", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:removeWantedVehicle", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:removeWantedVehicle", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:addAnnouncement", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:addAnnouncement", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:removeAnnouncement", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:removeAnnouncement", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:isCitizenNearby", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local identifier = data and data.identifier
        if not identifier then cb({ nearby = false }) return end

        local nearby = false
        local myCoords = GetEntityCoords(PlayerPedId())

        for _, playerId in ipairs(GetActivePlayers()) do
            if playerId ~= PlayerId() then
                local serverId = GetPlayerServerId(playerId)
                local ped = GetPlayerPed(playerId)
                if ped and DoesEntityExist(ped) then
                    local dist = #(myCoords - GetEntityCoords(ped))
                    if dist <= 10.0 then
                        -- Vérifier si c'est le bon citoyen via le serveur
                        local isMatch = TriggerServerCallback("police:checkCitizenIdentifier", serverId, identifier)
                        if isMatch then
                            nearby = true
                            break
                        end
                    end
                end
            end
        end

        cb({ nearby = nearby })
    end)
    if not ok then cb({ nearby = false }) end
end)

RegisterNuiCallback("police:addWantedNotice", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:addWantedNotice", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

RegisterNuiCallback("police:removeWantedNotice", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:removeWantedNotice", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)


-- MDT Logs (boss only)
RegisterNuiCallback("police:getMdtLogs", function(_, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getMdtLogs")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

-- Settings: grade permissions
RegisterNuiCallback("police:getGradesPermissions", function(_, cb)
    local ok, err = pcall(function()
        local response = TriggerServerCallback("police:getGradesPermissions")
        cb(response or {})
    end)
    if not ok then
        print("[MDT] Error in getGradesPermissions: " .. tostring(err))
        cb({})
    end
end)

RegisterNuiCallback("police:updateGradePermissions", function(data, cb)
    local ok, err = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("police:updateGradePermissions", data)
        cb(response or { success = false })
    end)
    if not ok then
        print("[MDT] Error in updateGradePermissions: " .. tostring(err))
        cb({ success = false })
    end
end)

-- Refresh panel when permissions change (triggered by server)
RegisterNetEvent("police:refreshPanel", function()
    if isPanelOpen then
        VFW.Nui.policePanel(true)
    end
end)

-- Relay server-side citizen update to NUI
RegisterNetEvent("police:nui:citizenUpdated", function(identifier)
    SendNUIMessage({ action = "nui:citizen:updated", data = { identifier = identifier } })
end)

RegisterNuiCallback("police:getImpoundedVehicles", function(_, cb)
    local ok = pcall(function()
        local response = TriggerServerCallback("police:getImpoundedVehicles")
        if response then
            for _, v in ipairs(response) do
                local hash = type(v.model) == "number" and v.model or joaat(tostring(v.model))
                local make = GetMakeNameFromVehicleModel(hash) or ""
                local name = GetLabelText(GetDisplayNameFromVehicleModel(hash)) or ""
                if make ~= "" and make ~= "NULL" and name ~= "" and name ~= "NULL" then
                    v.model = make .. " " .. name
                elseif name ~= "" and name ~= "NULL" then
                    v.model = name
                else
                    v.model = "Inconnu"
                end
                v.firstname = v.owner_firstname
                v.lastname = v.owner_lastname
            end
        end
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("cayo_visa:milice:listVisaCitizens", function(_, cb)
    local ok = pcall(function()
        local response = TriggerServerCallback("cayo_visa:milice:listVisaCitizens")
        cb(response or {})
    end)
    if not ok then cb({}) end
end)

RegisterNuiCallback("cayo_visa:milice:updateExpiration", function(data, cb)
    local ok = pcall(function()
        data = ensureDecoded(data)
        local response = TriggerServerCallback("cayo_visa:milice:updateExpiration", data)
        cb(response or { success = false })
    end)
    if not ok then cb({ success = false }) end
end)

-- ── MDT Apple: units / alerts / live push ──────────────────────────────────

RegisterNuiCallback("police:units:getData", function(_, cb)
    local ok, response = pcall(TriggerServerCallback, "police:units:getData")
    cb((ok and response) or { units = {}, myUnitId = nil })
end)

RegisterNuiCallback("police:units:createUnit", function(data, cb)
    local ok, response = pcall(function()
        data = ensureDecoded(data)
        return TriggerServerCallback("police:units:createUnit", data or {})
    end)
    cb((ok and response) or { success = false, message = "Erreur serveur" })
end)

RegisterNuiCallback("police:units:joinUnit", function(data, cb)
    data = ensureDecoded(data)
    TriggerServerEvent("police:units:joinUnit", data or {})
    cb({ success = true })
end)

RegisterNuiCallback("police:units:leaveUnit", function(_, cb)
    TriggerServerEvent("police:units:leaveUnit")
    cb({ success = true })
end)

RegisterNuiCallback("police:units:assign", function(data, cb)
    local ok, response = pcall(function()
        data = ensureDecoded(data)
        return TriggerServerCallback("police:units:assign", data or {})
    end)
    cb((ok and response) or { success = false, message = "Erreur serveur" })
end)

RegisterNuiCallback("police:units:remove", function(data, cb)
    local ok, response = pcall(function()
        data = ensureDecoded(data)
        return TriggerServerCallback("police:units:remove", data or {})
    end)
    cb((ok and response) or { success = false, message = "Erreur serveur" })
end)

RegisterNuiCallback("police:units:updateMeta", function(data, cb)
    data = ensureDecoded(data)
    TriggerServerEvent("police:units:updateMeta", data or {})
    cb({ success = true })
end)

RegisterNuiCallback("police:units:changeMatricule", function(data, cb)
    local ok, response = pcall(function()
        data = ensureDecoded(data)
        return TriggerServerCallback("police:units:changeMatricule", data)
    end)
    cb((ok and response) or { success = false })
end)

RegisterNuiCallback("police:units:rebuildMatricules", function(_, cb)
    local ok, response = pcall(TriggerServerCallback, "police:units:rebuildMatricules")
    cb((ok and response) or { success = false })
end)

RegisterNuiCallback("police:units:matriculeGaps", function(_, cb)
    local ok, response = pcall(TriggerServerCallback, "police:units:matriculeGaps")
    cb((ok and response) or { gaps = {} })
end)

RegisterNuiCallback("police:mdt:getAlerts", function(_, cb)
    local ok, response = pcall(TriggerServerCallback, "police:mdt:getAlerts")
    cb((ok and response) or {})
end)

RegisterNuiCallback("police:mdt:getMapCompanies", function(_, cb)
    local ok, response = pcall(TriggerServerCallback, "police:mdt:getMapCompanies")
    cb((ok and response) or {})
end)

RegisterNuiCallback("police:mdt:getMyCoords", function(_, cb)
    local ped = PlayerPedId()
    local c = GetEntityCoords(ped)
    cb({ x = c.x + 0.0, y = c.y + 0.0, z = c.z + 0.0 })
end)

RegisterNuiCallback("police:mdt:clearAlert", function(data, cb)
    data = ensureDecoded(data)
    local ok, response = pcall(TriggerServerCallback, "police:mdt:finishAlert", data or {})
    cb((ok and response) or { success = false })
end)

RegisterNuiCallback("police:mdt:takeAlert", function(data, cb)
    data = ensureDecoded(data)
    local ok, response = pcall(TriggerServerCallback, "police:mdt:takeAlert", data or {})
    cb((ok and response) or { success = false })
end)

RegisterNuiCallback("police:mdt:finishAlert", function(data, cb)
    data = ensureDecoded(data)
    local ok, response = pcall(TriggerServerCallback, "police:mdt:finishAlert", data or {})
    cb((ok and response) or { success = false })
end)

RegisterNuiCallback("police:mdt:setWaypoint", function(data, cb)
    data = ensureDecoded(data) or {}
    local x, y = tonumber(data.x), tonumber(data.y)
    if x and y then
        SetNewWaypoint(x + 0.0, y + 0.0)
    end
    cb({ success = true })
end)

RegisterNetEvent("mdtApple:update", function(payload)
    if not isPanelOpen then return end
    SendNUIMessage({ action = "mdtApple:update", data = payload or {} })
end)

RegisterNetEvent("mdtApple:alert", function(alert)
    alert = alert or {}
    if isPanelOpen then
        SendNUIMessage({ action = "mdtApple:alert", data = alert })
    end
    -- Notifs / sons / blips → mdtApple:illegalPing / gofastPing (évite les doublons)
end)

local illegalBlips = {} -- [alertId] = blip
local gofastBlipId = nil

local function clearIllegalBlip(alertId)
    local blip = illegalBlips[alertId]
    if blip and DoesBlipExist(blip) then
        RemoveBlip(blip)
    end
    illegalBlips[alertId] = nil
    if gofastBlipId == alertId then gofastBlipId = nil end
end

local function upsertIllegalBlip(data)
    local id = data and data.id
    local x, y, z = tonumber(data and data.x), tonumber(data and data.y), tonumber(data and data.z) or 0.0
    if not id or not x or not y then return end
    local blip = illegalBlips[id]
    if blip and DoesBlipExist(blip) then
        SetBlipCoords(blip, x + 0.0, y + 0.0, z + 0.0)
    else
        blip = AddBlipForCoord(x + 0.0, y + 0.0, z + 0.0)
        SetBlipSprite(blip, tonumber(data.sprite) or 161)
        SetBlipColour(blip, tonumber(data.color) or 1)
        SetBlipScale(blip, 0.95)
        SetBlipAsShortRange(blip, false)
        BeginTextCommandSetBlipName("STRING")
        AddTextComponentSubstringPlayerName(tostring(data.title or "Alerte MDT"))
        EndTextCommandSetBlipName(blip)
        illegalBlips[id] = blip
    end
    if data.kind == "gofast" then gofastBlipId = id end
    if data.waypoint then
        SetNewWaypoint(x + 0.0, y + 0.0)
    end
end

local function playIllegalAlertSound(data)
    local name = (data and data.sound) or "Event_Start_Text"
    local set = (data and data.soundSet) or "GTAO_FM_Events_Soundset"
    PlaySoundFrontend(-1, name, set, true)
    -- Alerte sonore renforcée (Go Fast / braquages / tirs)
    local kind = data and data.kind
    local loud = kind == "gofast" or kind == "fleeca" or kind == "pacific"
        or kind == "jewelry" or kind == "supermarket" or kind == "atm"
        or kind == "gunshot" or kind == "burglary"
    if loud then
        CreateThread(function()
            Wait(280)
            PlaySoundFrontend(-1, "TIMER_STOP", "HUD_MINI_GAME_SOUNDSET", true)
            Wait(220)
            PlaySoundFrontend(-1, name, set, true)
            Wait(180)
            PlaySoundFrontend(-1, "Beep_Red", "HUD_FRONTEND_DEFAULT_SOUNDSET", true)
        end)
    end
end

local function handleIllegalPing(data, opts)
    data = data or {}
    opts = opts or {}
    if not VFW or not VFW.PlayerData or not VFW.PlayerData.job then return end
    if type(IsLawEnforcementJob) == "function" and not IsLawEnforcementJob(VFW.PlayerData.job.name) then
        return
    end
    if not opts.silentSound then
        playIllegalAlertSound(data)
    end
    upsertIllegalBlip(data)
    -- Blip temporaire (sauf Go Fast tracké jusqu'à la fin de mission)
    if data.kind ~= "gofast" and data.id then
        local alertId = data.id
        SetTimeout(8 * 60 * 1000, function()
            clearIllegalBlip(alertId)
        end)
    end
    -- HUD alertes police dédié (hors notifications générales)
    if not opts.silentUi then
        SendNUIMessage({
            action = "mdtApple:policeToast",
            data = {
                id = data.id,
                kind = data.kind or "illegal",
                group = data.group,
                title = data.title or "Alerte",
                message = data.message or "Nouvelle alerte — ouvre la carte Alertes",
                x = data.x,
                y = data.y,
                z = data.z,
                subtitle = opts.subtitle or "Dispatch",
                duration = opts.duration or (data.kind == "gofast" and 16000 or 12000),
            },
        })
    end
    -- Sync tablette si ouverte
    SendNUIMessage({ action = "mdtApple:alert", data = data })
end

RegisterNetEvent("mdtApple:illegalPing", function(data)
    handleIllegalPing(data, { subtitle = "Alerte" })
end)

RegisterNetEvent("mdtApple:gofastPing", function(data)
    data = data or {}
    data.kind = "gofast"
    data.sprite = data.sprite or 225
    data.color = data.color or 1
    data.waypoint = true
    data.sound = data.sound or "Event_Start_Text"
    data.soundSet = data.soundSet or "GTAO_FM_Events_Soundset"
    if data.update then
        data.message = data.message or "Go Fast — nouvelle position GPS (maj 10s)"
    end
    handleIllegalPing(data, {
        subtitle = "Poursuite",
        silentSound = data.update == true,
        silentUi = data.update == true, -- pas de toast à chaque maj 10s
    })
    if data.update then
        PlaySoundFrontend(-1, "Beep_Red", "HUD_FRONTEND_DEFAULT_SOUNDSET", true)
    end
end)

RegisterNetEvent("mdtApple:gofastClear", function(alertId)
    if alertId then
        clearIllegalBlip(alertId)
    elseif gofastBlipId then
        clearIllegalBlip(gofastBlipId)
    end
    SendNUIMessage({ action = "mdtApple:alertCleared", data = { id = alertId } })
    SendNUIMessage({
        action = "mdtApple:policeToast",
        data = {
            id = alertId or ("clear-" .. tostring(GetGameTimer())),
            kind = "gofast",
            title = "Go Fast",
            message = "Signal terminé — GPS retiré",
            subtitle = "Fin",
            duration = 6000,
            cleared = true,
        },
    })
end)

RegisterNetEvent("mdtApple:patrolAssigned", function(payload)
    SendNUIMessage({ action = "mdtApple:patrolAssigned", data = payload or {} })
    if VFW and VFW.ShowNotification then
        VFW.ShowNotification({
            type = "JAUNE",
            content = ("Affecte a la patrouille : %s"):format((payload and payload.name) or "Patrouille"),
        })
    end
end)

RegisterNetEvent("police:units:updated", function(payload)
    if not isPanelOpen then return end
    SendNUIMessage({ action = "mdtApple:update", data = { type = "units", data = payload } })
end)
