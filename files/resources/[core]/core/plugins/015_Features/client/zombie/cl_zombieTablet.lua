local isDrawerOpen = false
local openGen = 0

local function FetchZones()
    return TriggerServerCallback("zombie:getZones") or {}
end

local function ReleaseFocus()
    SetNuiFocus(false, false)
    SetNuiFocusKeepInput(false)
    VFW.Nui.Focus(false)
end

local function OpenZombieZoneDrawer()
    if isDrawerOpen then return end

    local pg = VFW.PlayerGlobalData
    if not pg or not pg.permissions then return end
    if not pg.permissions["builder_zombie"] then
        VFW.ShowNotification({ type = "STAFF", variant = "ERROR", subtitle = "Zombie", message = "Pas la permission" })
        return
    end

    -- Sécurité : si le hub Gestion est encore là, il reprendrait le focus.
    if StaffMenu and StaffMenu.IsGestionHubOpen and StaffMenu.IsGestionHubOpen() then
        StaffMenu.CloseGestionHub()
    end
    pcall(function() exports['VUI']:CloseAll() end)

    isDrawerOpen = true
    openGen = openGen + 1
    local gen = openGen

    local coords = GetEntityCoords(PlayerPedId())
    SendNUIMessage({
        action = "nui:zombieZoneDrawer:open",
        data = {
            zones = {},
            playerCoords = { x = coords.x, y = coords.y },
        }
    })
    VFW.Nui.Focus(true)

    CreateThread(function()
        local zones = FetchZones()
        -- Fermé pendant le fetch : ne PAS renvoyer "open" (sinon UI visible sans souris).
        if not isDrawerOpen or gen ~= openGen then return end
        local pos = GetEntityCoords(PlayerPedId())
        SendNUIMessage({
            action = "nui:zombieZoneDrawer:open",
            data = {
                zones = zones,
                playerCoords = { x = pos.x, y = pos.y },
            }
        })
        if isDrawerOpen and gen == openGen then
            VFW.Nui.Focus(true)
        end
    end)
end

local function CloseZombieZoneDrawer()
    if not isDrawerOpen then
        -- Même si le flag est faux, forcer la disparition UI + focus (état cassé).
        SendNUIMessage({ action = "nui:zombieZoneDrawer:close" })
        ReleaseFocus()
        return
    end
    isDrawerOpen = false
    openGen = openGen + 1
    SendNUIMessage({ action = "nui:zombieZoneDrawer:close" })
    ReleaseFocus()
end

RegisterNUICallback("zombieZoneDrawer:close", function(_, cb)
    CloseZombieZoneDrawer()
    cb({})
end)

RegisterNUICallback("zombieZoneDrawer:refreshData", function(_, cb)
    local zones = FetchZones()
    local coords = GetEntityCoords(PlayerPedId())
    cb({ zones = zones, playerCoords = { x = coords.x, y = coords.y } })
end)

RegisterNUICallback("zombieZoneDrawer:create", function(data, cb)
    if not data or not data.name or not data.points or #data.points < 3 then
        cb({ success = false })
        return
    end

    local result = TriggerServerCallback("zombie:createZone", {
        name = data.name,
        polygon = data.points,
        max_zombies = data.max_zombies or 10,
    })

    if result and result.success then
        local zones = FetchZones()
        local coords = GetEntityCoords(PlayerPedId())
        cb({ success = true, zones = zones, playerCoords = { x = coords.x, y = coords.y } })
    else
        cb({ success = false })
    end
end)

-- ESC / pause : si la tablette est ouverte, on la ferme proprement (évite camera libre + UI fantôme).
CreateThread(function()
    while true do
        if isDrawerOpen then
            DisableControlAction(0, 200, true) -- pause map
            DisableControlAction(0, 199, true)
            if IsDisabledControlJustReleased(0, 200) or IsDisabledControlJustReleased(0, 322) then
                CloseZombieZoneDrawer()
            end
            Wait(0)
        else
            Wait(400)
        end
    end
end)

exports("OpenZombieZoneDrawer", function()
    OpenZombieZoneDrawer()
end)

exports("CloseZombieZoneDrawer", function()
    CloseZombieZoneDrawer()
end)
