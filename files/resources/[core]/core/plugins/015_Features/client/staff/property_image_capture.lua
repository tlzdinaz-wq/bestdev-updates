-- Photos des intérieurs de propriétés : Gestion > Images > Propriétés > « Générer les photos ».
-- Pour chaque intérieur, on charge son IPL, on se place (invisible) à l'entrée, on pose la caméra prévue par la config
-- (Property[...].data[i].cam), on prend la photo (screenshot-basic), la page NUI la recadre en webp
-- (gestion:images:capture → gestion:images:captureProcessed, kind = "property") et le serveur l'envoie sur FiveManage
-- (staff/326_property_images.lua). Retour ou Échap interrompt le lot.

local job = nil
local waiters = {}

local function guard()
    if not (StaffMenu and StaffMenu.IsGestionHubOpen and StaffMenu.IsGestionHubOpen()) then return false end
    local perms = (VFW.PlayerGlobalData and VFW.PlayerGlobalData.permissions) or {}
    return perms["dev"] == true or perms["gestion_items"] == true or perms["staff"] == true or perms["server_management"] == true
end

local function notify(variant, message)
    VFW.ShowNotification({ type = 'STAFF', variant = variant, subtitle = 'Images', message = message })
end

local function send(action, data)
    SendNUIMessage({ action = action, data = data })
end

local function await(id, timeoutMs)
    local p = promise.new()
    waiters[id] = p
    SetTimeout(timeoutMs or 30000, function()
        if waiters[id] == p then
            waiters[id] = nil
            p:resolve({ ok = false, error = "Délai dépassé (recadrage / enregistrement)." })
        end
    end)
    return Citizen.Await(p)
end

local function resolve(id, result)
    local p = waiters[id]
    if not p then return end
    waiters[id] = nil
    p:resolve(result)
end

local function screenshot()
    local p = promise.new()
    local done = false
    exports['screenshot-basic']:requestScreenshot({ encoding = 'png' }, function(data)
        if done then return end
        done = true
        p:resolve(data)
    end)
    SetTimeout(10000, function()
        if done then return end
        done = true
        p:resolve(nil)
    end)
    return Citizen.Await(p)
end

local function findProperty(id)
    for _, category in ipairs({ "Appartement", "Garage", "Entrepot" }) do
        local group = Property and Property[category]
        if group and type(group.data) == "table" then
            for _, prop in ipairs(group.data) do
                if prop.id == id then return prop end
            end
        end
    end
    return nil
end

local function clearCam()
    if job and job.cam then
        RenderScriptCams(false, false, 0, true, true)
        DestroyCam(job.cam, false)
        job.cam = nil
    end
    ClearFocus()
end

--- Charge l'intérieur et cadre la caméra de la config. Renvoie true ou false, raison.
local function stage(prop)
    local cam = prop.cam
    if type(cam) ~= "table" or type(cam.CamCoords) ~= "table" then return false, "pas de caméra dans la config" end
    local c = cam.CamCoords
    local r = cam.CamRot or { x = 0.0, y = 0.0, z = 0.0 }

    if type(prop.ipl) == "function" then
        local ok, err = pcall(prop.ipl)
        if not ok then return false, "IPL : " .. tostring(err) end
    end

    local ped = PlayerPedId()
    local entry = prop.pos or prop.leave or vector3(c.x, c.y, c.z)
    RequestCollisionAtCoord(entry.x, entry.y, entry.z)
    SetEntityCoordsNoOffset(ped, entry.x, entry.y, entry.z, false, false, false)
    SetFocusPosAndVel(c.x, c.y, c.z, 0.0, 0.0, 0.0)

    local interior = GetInteriorAtCoords(c.x, c.y, c.z)
    if interior and interior ~= 0 then
        PinInteriorInMemory(interior)
        local deadline = GetGameTimer() + 6000
        while not IsInteriorReady(interior) and GetGameTimer() < deadline do Wait(50) end
        RefreshInterior(interior)
    end

    clearCam()
    job.cam = CreateCam("DEFAULT_SCRIPTED_CAMERA", true)
    SetCamCoord(job.cam, c.x + 0.0, c.y + 0.0, c.z + 0.0)
    SetCamRot(job.cam, (r.x or 0.0) + 0.0, (r.y or 0.0) + 0.0, (r.z or 0.0) + 0.0, 2)
    SetCamFov(job.cam, (tonumber(cam.Fov) or 45.0) + 15.0) -- un peu plus large que l'aperçu : la photo montre la pièce
    SetCamActive(job.cam, true)
    RenderScriptCams(true, false, 0, true, true)
    Wait(1800) -- textures et éclairage de l'intérieur
    return true
end

local function hudThread(current)
    CreateThread(function()
        while job == current do
            DisableControlAction(0, 200, true)
            if IsDisabledControlJustPressed(0, 200) or IsControlJustPressed(0, 177) then
                current.stop = true
            end
            HideHudAndRadarThisFrame()
            if current.drawing then
                local it = current.items[current.index or 1]
                local label = string.format("Propriétés  —  %d / %d  %s   (Retour : arrêter)",
                    current.index or 0, #current.items, it and it.name or "")
                SetTextFont(4)
                SetTextScale(0.38, 0.38)
                SetTextColour(255, 255, 255, 220)
                SetTextDropShadow()
                SetTextCentre(true)
                BeginTextCommandDisplayText("STRING")
                AddTextComponentSubstringPlayerName(label)
                EndTextCommandDisplayText(0.5, 0.93)
            end
            Wait(0)
        end
    end)
end

local function setupPlayer()
    TriggerServerEvent("core:server:instanceCreator", true)
    local ped = PlayerPedId()
    local restore = {
        coords = GetEntityCoords(ped),
        heading = GetEntityHeading(ped),
        hour = VFW.currentHour or 12,
        minute = VFW.currentMinute or 0,
        weather = GlobalState.EnvironmentWeather or VFW.currentWeather or "EXTRASUNNY",
    }
    DoScreenFadeOut(500)
    Wait(600)
    DisplayRadar(false)
    DisplayHud(false)
    VFW.Nui.HudVisible(false)
    SetEntityVisible(ped, false, false)
    FreezeEntityPosition(ped, true)
    SetEntityInvincible(ped, true)
    return restore
end

local function restorePlayer(restore)
    if not restore then return end
    local ped = PlayerPedId()
    RequestCollisionAtCoord(restore.coords.x, restore.coords.y, restore.coords.z)
    SetEntityCoords(ped, restore.coords.x, restore.coords.y, restore.coords.z, false, false, false, false)
    SetEntityHeading(ped, restore.heading)
    SetEntityVisible(ped, true, false)
    FreezeEntityPosition(ped, false)
    SetEntityInvincible(ped, false)
    NetworkOverrideClockTime(restore.hour, restore.minute, 0)
    SetWeatherTypeOvertimePersist(restore.weather, 0.0)
    TriggerServerEvent("core:server:instanceCreator", false)
end

local function finish(current)
    current.drawing = false
    clearCam()
    job = nil
    DoScreenFadeOut(300)
    Wait(350)
    restorePlayer(current.restore)
    DisplayRadar(true)
    DisplayHud(true)
    VFW.Nui.HudVisible(true)
    Wait(500)
    DoScreenFadeIn(400)
    Wait(300)

    send("gestion:images:generateDone", { kind = "property", ok = current.ok, fail = current.fail, total = #current.items, stopped = current.stop == true })
    if StaffMenu and StaffMenu.UncoverGestionHub then StaffMenu.UncoverGestionHub() end
    if StaffMenu and StaffMenu.OpenImageManager then StaffMenu.OpenImageManager("proprietes") end

    if current.stop then
        notify('INFO', string.format("Photos interrompues : %d enregistrée(s), %d échec(s).", current.ok, current.fail))
    else
        notify(current.fail > 0 and 'ERROR' or 'SUCCESS', string.format("%d photo(s) de propriétés envoyée(s) sur FiveManage, %d échec(s).", current.ok, current.fail))
    end
end

local function run(current)
    if StaffMenu and StaffMenu.CoverGestionHub then StaffMenu.CoverGestionHub() end
    VFW.Nui.Focus(false, false)
    Wait(200)
    current.restore = setupPlayer()
    current.drawing = true
    hudThread(current)
    CreateThread(function()
        while job == current do
            -- lumière de jour pour les fenêtres des penthouses et des villas
            SetWeatherTypeOvertimePersist('EXTRASUNNY', 0.0)
            NetworkOverrideClockTime(13, 0, 0)
            Wait(0)
        end
    end)

    local faded = true
    for i = 1, #current.items do
        if current.stop then break end
        local it = current.items[i]
        current.index = i
        local prop = findProperty(it.id)
        local result
        local staged, why = false, "intérieur introuvable"
        if prop then staged, why = stage(prop) end
        if faded then DoScreenFadeIn(300); Wait(350); faded = false end
        if not staged then
            result = { ok = false, error = why }
        else
            current.drawing = false
            Wait(60)
            local shot = screenshot()
            current.drawing = true
            if not shot then
                result = { ok = false, error = "capture d'écran impossible" }
            else
                local id = string.format("prop_%s_%d", it.id, GetGameTimer())
                send("gestion:images:capture", { id = id, kind = "property", key = it.id, index = i, total = #current.items, base64 = shot })
                result = await(id, 30000)
            end
        end
        if result and result.ok then current.ok = current.ok + 1 else current.fail = current.fail + 1 end
        send("gestion:images:progress", {
            kind = "property", index = i, total = #current.items, model = it.id,
            ok = result and result.ok == true, url = result and result.url, error = result and result.error,
        })
    end

    finish(current)
end

-- Liste des intérieurs pour l'onglet Propriétés.
RegisterNUICallback("gestion:images:properties", function(_, cb)
    if not guard() then
        cb({ ok = false, error = "Vous n'avez pas la permission de gérer les images.", properties = {} })
        return
    end
    cb({ ok = true, properties = VFW.PropertyImageList and VFW.PropertyImageList() or {} })
end)

RegisterNUICallback("gestion:images:deleteProperty", function(data, cb)
    if not guard() then cb({ ok = false }) return end
    local ok = TriggerServerCallback("vfw:server:deletePropertyImage", data and data.id)
    cb({ ok = ok == true })
end)

RegisterNUICallback("gestion:images:generateProperties", function(data, cb)
    if not guard() then
        cb({ ok = false, error = "Vous n'avez pas la permission de gérer les images." })
        return
    end
    if job
        or (VFW.OutfitCaptureBusy and VFW.OutfitCaptureBusy())
        or (VFW.VehicleImageCaptureBusy and VFW.VehicleImageCaptureBusy()) then
        cb({ ok = false, error = "Une capture est déjà en cours." })
        return
    end
    data = type(data) == "table" and data or {}
    local onlyMissing = data.onlyMissing ~= false
    local category = (data.category == "Appartement" or data.category == "Garage" or data.category == "Entrepot") and data.category or nil
    local wanted = nil
    if type(data.ids) == "table" then
        wanted = {}
        for _, id in ipairs(data.ids) do
            if type(id) == "string" then wanted[id] = true end
        end
    end
    cb({ ok = true })

    CreateThread(function()
        local items = {}
        for _, row in ipairs(VFW.PropertyImageList and VFW.PropertyImageList() or {}) do
            local keep = row.hasCam
            if keep and wanted then keep = wanted[row.id] == true
            else
                if keep and category then keep = row.category == category end
                if keep and onlyMissing then keep = not row.imageUrl end
            end
            if keep then items[#items + 1] = { id = row.id, name = row.name } end
        end
        if #items == 0 then
            notify('INFO', "Rien à photographier : ces propriétés ont déjà une photo.")
            send("gestion:images:generateDone", { kind = "property", ok = 0, fail = 0, total = 0 })
            return
        end
        job = { items = items, index = 0, ok = 0, fail = 0, stop = false, drawing = false }
        run(job)
    end)
end)

function VFW.PropertyImageCaptureBusy()
    return job ~= nil
end

function VFW.PropertyImageCaptureStop()
    if job then job.stop = true end
end

function VFW.PropertyImageProcessed(data)
    if not job or type(data) ~= "table" or type(data.id) ~= "string" then return end
    if not data.ok or type(data.base64) ~= "string" or data.base64 == "" then
        resolve(data.id, { ok = false, error = data.error or "Recadrage impossible." })
        return
    end
    local key = data.id:match("^prop_(.+)_%d+$")
    TriggerServerEvent("core:propertyImages:saveCapture", { id = data.id, key = key, base64 = data.base64 })
end

RegisterNetEvent("core:propertyImages:saveResult", function(result)
    if type(result) ~= "table" or type(result.id) ~= "string" then return end
    resolve(result.id, result)
end)

AddEventHandler("onResourceStop", function(res)
    if res ~= GetCurrentResourceName() or not job then return end
    local current = job
    current.stop = true
    clearCam()
    restorePlayer(current.restore)
    DisplayRadar(true)
    DisplayHud(true)
end)
