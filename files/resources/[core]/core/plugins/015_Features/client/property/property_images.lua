-- Photos des intérieurs (serveur : staff/326_property_images.lua, générées depuis Gestion > Images > Propriétés).
-- VFW.PropertyImage(id) : l'adresse FiveManage de la photo de l'intérieur, sinon nil.

local images = {}

---@param id string
---@return string|nil
function VFW.PropertyImage(id)
    if type(id) ~= "string" then return nil end
    return images[id:lower()]
end

--- Liste de tous les intérieurs, pour Gestion > Images > Propriétés.
function VFW.PropertyImageList()
    local out = {}
    local labels = { Appartement = "Habitations", Garage = "Garages", Entrepot = "Entrepôts" }
    for _, category in ipairs({ "Appartement", "Garage", "Entrepot" }) do
        local group = Property and Property[category]
        if group and type(group.data) == "table" then
            for _, prop in ipairs(group.data) do
                if type(prop.id) == "string" then
                    out[#out + 1] = {
                        id = prop.id,
                        name = prop.name or prop.id,
                        category = category,
                        categoryLabel = labels[category] or category,
                        hasCam = type(prop.cam) == "table" and type(prop.cam.CamCoords) == "table",
                        imageUrl = images[prop.id:lower()],
                    }
                end
            end
        end
    end
    return out
end

local function apply(changes)
    if type(changes) ~= "table" then return end
    for key, url in pairs(changes) do
        if type(key) == "string" then
            images[key:lower()] = (type(url) == "string" and url ~= "") and url or nil
        end
    end
end

RegisterNetEvent("core:propertyImages:changed", apply)

CreateThread(function()
    while not (VFW.IsPlayerLoaded and VFW.IsPlayerLoaded()) do Wait(1000) end
    apply(TriggerServerCallback("vfw:server:getPropertyImages"))
end)
