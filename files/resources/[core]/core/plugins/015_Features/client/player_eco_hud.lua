-- HUD job / gang / liquide / banque — style 100% personnalisable (Panel HUD).

local hideEco = GetResourceKvpString("hide_player_eco") == "1"
local pushEco

local DEFAULT_ECO_STYLE = {
    preset = "badges",
    size = "md",
    bg = "#101218",
    bgAlpha = 0,
    border = "#ffffff",
    borderAlpha = 0,
    borderWidth = 0,
    radius = 999,
    text = "#ffffff",
    label = "#ffffff",
    labelAlpha = 58,
    cash = "#7de8a8",
    bank = "#9ec4ff",
    padY = 0,
    padX = 0,
    gap = 6,
    fontSize = 14,
    layout = "row",
    showJob = true,
    showGang = true,
    showCash = true,
    showBank = true,
    shadow = 0,
    dividers = false,
    segBg = "",
    segBgAlpha = 70,
    segBorder = "",
    segBorderAlpha = 14,
    segRadius = 0,
}

local function copyDefaults()
    local out = {}
    for k, v in pairs(DEFAULT_ECO_STYLE) do
        out[k] = v
    end
    return out
end

local function readEcoStyle()
    local raw = GetResourceKvpString("player_eco_custom_v1")
    local style = copyDefaults()
    if type(raw) == "string" and raw ~= "" then
        local ok, decoded = pcall(json.decode, raw)
        if ok and type(decoded) == "table" then
            for k, v in pairs(decoded) do
                if style[k] ~= nil and v ~= nil then
                    style[k] = v
                end
            end
        end
    end
    return style
end

local ecoStyle = readEcoStyle()

function GetEcoHudCustom()
    return ecoStyle
end

function ApplyEcoHudCustom(style)
    if type(style) ~= "table" then return end
    for k, _ in pairs(DEFAULT_ECO_STYLE) do
        if style[k] ~= nil then
            ecoStyle[k] = style[k]
        end
    end
    -- Champs optionnels des presets (pilules / cartes)
    for _, key in ipairs({ "preset", "size", "segBg", "segBgAlpha", "segBorder", "segBorderAlpha", "segRadius" }) do
        if style[key] ~= nil then
            ecoStyle[key] = style[key]
        end
    end
    SetResourceKvp("player_eco_custom_v1", json.encode(ecoStyle))
    pushEco()
end

-- Compat anciens menus (plus utilisés par le Panel HUD)
function EcoHudStyleList()
    return { "Personnalisé" }
end

function EcoHudStyleAt(_)
    return "custom"
end

function EcoHudStyleId()
    return "custom", 1
end

function ApplyEcoHudStyle(_)
    pushEco()
end

local function moneyText(amount)
    local n = math.floor(tonumber(amount) or 0)
    local negative = n < 0
    local digits = tostring(math.abs(n))
    local formatted = digits:reverse():gsub("(%d%d%d)", "%1 "):reverse():gsub("^ ", "")
    if negative then
        formatted = "-" .. formatted
    end
    return formatted .. " $"
end

local function cashAmount()
    local total = 0
    local inventory = VFW.PlayerData and VFW.PlayerData.inventory
    if type(inventory) == "table" then
        for i = 1, #inventory do
            local item = inventory[i]
            if item and item.name == "money" then
                total = total + (tonumber(item.count) or 0)
            end
        end
    end
    if total == 0 and VFW.GetAccount then
        local account = VFW.GetAccount("money")
        if account then
            total = tonumber(account.money) or 0
        end
    end
    return total
end

local function bankAmount()
    if not VFW.GetAccount then return 0 end
    local account = VFW.GetAccount("bank")
    return account and (tonumber(account.money) or 0) or 0
end

local function jobLabel()
    local job = VFW.PlayerData and VFW.PlayerData.job
    if type(job) ~= "table" or not job.name or job.name == "unemployed" then
        return "Sans emploi"
    end
    return job.label or job.name
end

local function gangLabel()
    local faction = VFW.PlayerData and VFW.PlayerData.faction
    if type(faction) == "table" then
        if faction.name and faction.name ~= "" and faction.name ~= "nocrew" then
            return faction.label or faction.name
        end
    elseif type(faction) == "string" and faction ~= "" and faction ~= "nocrew" then
        return faction
    end

    local job2 = VFW.PlayerData and VFW.PlayerData.job2
    if type(job2) == "table" and job2.name and job2.name ~= "" and job2.name ~= "unemployed" and job2.name ~= "nocrew" then
        return job2.label or job2.name
    end
    return "Aucun"
end

function pushEco()
    SendNUIMessage({
        action = "nui:playerEco",
        data = {
            visible = not hideEco,
            job = jobLabel(),
            gang = gangLabel(),
            cash = moneyText(cashAmount()),
            bank = moneyText(bankAmount()),
            style = "custom",
            custom = ecoStyle,
        }
    })
end

function TogglePlayerEcoHud(hidden)
    hideEco = hidden == true
    SetResourceKvp("hide_player_eco", hideEco and "1" or "0")
    pushEco()
end

RegisterNetEvent("vfw:setJob", function()
    pushEco()
end)

RegisterNetEvent("vfw:setFaction", function()
    pushEco()
end)

RegisterNetEvent("vfw:setAccountMoney", function()
    pushEco()
end)

RegisterNetEvent("vfw:addInventoryItem", function()
    pushEco()
end)

RegisterNetEvent("vfw:removeInventoryItem", function()
    pushEco()
end)

AddEventHandler("vfw:setPlayerData", function(key)
    if key == "job" or key == "job2" or key == "faction" or key == "accounts" or key == "inventory" then
        pushEco()
    end
end)

CreateThread(function()
    while not (VFW.PlayerData and VFW.PlayerData.job) do
        Wait(500)
    end
    pushEco()
    while true do
        Wait(hideEco and 4000 or 1500)
        pushEco()
    end
end)
