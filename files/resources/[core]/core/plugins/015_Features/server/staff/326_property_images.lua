-- Photos des intérieurs de propriétés : Gestion > Images > Propriétés (« Générer les photos »). Le client se place à la
-- caméra prévue pour chaque intérieur (Property[...].data[i].cam), prend la photo (screenshot-basic), la page NUI la
-- recadre en webp, et l'image part ici sur FiveManage. L'adresse est gardée en base (table property_images) : elle survit
-- aux mises à jour, qui remplacent le dossier core. La tablette Dynasty 8 l'affiche (VFW.PropertyImage côté client).

local MAX_B64 = 1500000
local FOLDER_CONVAR = "core_fivemanage_properties_path"

local images = {}   -- [clé de l'intérieur] = url
local loaded = false

local function staffOk(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    if xPlayer.hasPermission("dev")
        or xPlayer.hasPermission("gestion_items")
        or xPlayer.hasPermission("staff")
        or xPlayer.hasPermission("admin")
        or xPlayer.hasPermission("server_management") then
        return xPlayer
    end
    return nil
end

local function cleanKey(value)
    if type(value) ~= "string" then return nil end
    value = value:lower()
    if not value:match("^[%w_%-]+$") or #value > 64 then return nil end
    return value
end

local function folder()
    local f = GetConvar(FOLDER_CONVAR, "")
    if f ~= "" then return f end
    return "properties"
end

local function broadcast(changes)
    TriggerClientEvent("core:propertyImages:changed", -1, changes)
end

CreateThread(function()
    while not VFW.Ready do Wait(250) end
    local ok, err = pcall(MySQL.query.await, [[
        CREATE TABLE IF NOT EXISTS `property_images` (
            `property_key` VARCHAR(64) NOT NULL,
            `url` VARCHAR(512) NOT NULL,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`property_key`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])
    if not ok then
        console.error("[photos propriétés] table property_images : " .. tostring(err))
        return
    end
    local okRows, rows = pcall(MySQL.query.await, "SELECT property_key, url FROM property_images")
    if okRows and type(rows) == "table" then
        for i = 1, #rows do
            local key = cleanKey(rows[i].property_key)
            if key and type(rows[i].url) == "string" and rows[i].url ~= "" then images[key] = rows[i].url end
        end
    end
    loaded = true
    broadcast(images)
end)

VFW.PropertyImages = VFW.PropertyImages or {}

function VFW.PropertyImages.Get(key)
    key = cleanKey(key)
    return key and images[key] or nil
end

function VFW.PropertyImages.All()
    local out = {}
    for key, url in pairs(images) do out[key] = url end
    return out
end

-- Ouvert à tous : le catalogue Dynasty 8 est public.
RegisterServerCallback("vfw:server:getPropertyImages", function()
    return VFW.PropertyImages.All()
end)

RegisterNetEvent("core:propertyImages:saveCapture", function(payload)
    local src = source
    local function reply(ok, err, url)
        TriggerClientEvent("core:propertyImages:saveResult", src, {
            id = type(payload) == "table" and payload.id or nil,
            ok = ok, error = err, url = url,
        })
    end

    if not staffOk(src) then return reply(false, "Permission refusée.") end
    if type(payload) ~= "table" or type(payload.id) ~= "string" then return reply(false, "Requête invalide.") end
    if not loaded then return reply(false, "Les photos ne sont pas encore chargées, réessaie dans un instant.") end
    if not (VFW.FiveManage and VFW.FiveManage.ApiKey and VFW.FiveManage.ApiKey()) then
        return reply(false, "Clé FiveManage absente : renseigne FIVEMANAGE_MEDIA_API_KEY dans server.cfg.")
    end

    local key = cleanKey(payload.key)
    if not key then return reply(false, "Propriété invalide.") end

    local b64 = payload.base64
    if type(b64) ~= "string" or b64 == "" then return reply(false, "Image absente.") end
    b64 = b64:gsub("^data:[^,]*,", "")
    if #b64 > MAX_B64 then return reply(false, "Image trop lourde.") end
    if b64:sub(1, 5) ~= "UklGR" then return reply(false, "Format inattendu (webp attendu).") end

    local url = VFW.FiveManage.UploadBase64("data:image/webp;base64," .. b64, "property_" .. key .. ".webp", folder())
    if not url then return reply(false, "Upload FiveManage échoué (voir la console serveur).") end

    local ok, err = pcall(MySQL.query.await, [[
        INSERT INTO property_images (property_key, url) VALUES (?, ?)
        ON DUPLICATE KEY UPDATE url = VALUES(url)
    ]], { key, url })
    if not ok then
        console.error("[photos propriétés] enregistrement de " .. key .. " : " .. tostring(err))
        return reply(false, "Image envoyée mais pas enregistrée en base (voir la console serveur).")
    end

    images[key] = url
    broadcast({ [key] = url })
    reply(true, nil, url)
end)

RegisterServerCallback("vfw:server:deletePropertyImage", function(source, key)
    if not staffOk(source) then return false end
    key = cleanKey(key)
    if not key or not images[key] then return false end
    local ok = pcall(MySQL.update.await, "DELETE FROM property_images WHERE property_key = ?", { key })
    if not ok then return false end
    images[key] = nil
    broadcast({ [key] = false })
    return true
end)
