local RECORD_TYPES = {
    traffic_ticket = true,
    arrest_report = true,
    criminal_record = true,
    complaint = true,
    deposition = true,
    intervention_report = true,
    seizure_report = true,
}

local function officer(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    if not MiscB.IsLawEnforcement(xPlayer) then return nil end
    return xPlayer
end

local function officerOrJustice(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end
    if MiscB.IsLawEnforcement(xPlayer) then return xPlayer end
    if MiscB.HasJob(xPlayer, { "justice", "doj", "gouvernement" }) then return xPlayer end
    return nil
end

local function citizenIdentifier(data)
    if type(data) ~= "table" then return nil end
    local id = data.identifier or data.citizenIdentifier or data.citizen_identifier or data.targetIdentifier
    if type(id) ~= "string" or #id > 80 then return nil end
    return id
end

-- ══════════════════════════════════════════════════════════════════════════
-- Journal du MDT (onglet « Logs MDT »)
--
-- La table `police_mdt_logs` et sa lecture (`police:getMdtLogs`) existaient, mais rien
-- n'y écrivait : l'onglet affichait « Aucun log enregistré » quoi qu'il arrive. On trace
-- ici toutes les actions qui modifient quelque chose, avec leur auteur.
-- ══════════════════════════════════════════════════════════════════════════

local LOG_KEEP = 2000
local logCount = 0

--- Écrit une ligne de journal.
---@param xPlayer table|nil
---@param action string libellé court affiché dans l'onglet
---@param payload any données de l'action (résumées en JSON)
local function logMdt(xPlayer, action, payload)
    if not xPlayer then return end

    local details = ""
    if payload ~= nil then
        local ok, encoded = pcall(json.encode, payload)
        if ok and type(encoded) == "string" then
            details = #encoded > 900 and (encoded:sub(1, 900) .. "…") or encoded
        end
    end

    MiscB.Update([[
        INSERT INTO police_mdt_logs (identifier, player_name, job_name, action, details)
        VALUES (?, ?, ?, ?, ?)
    ]], { xPlayer.identifier, xPlayer.name or "", MiscB.JobName(xPlayer), action, details })

    -- Purge périodique : le journal ne doit pas grossir indéfiniment.
    logCount = logCount + 1
    if logCount >= 200 then
        logCount = 0
        MiscB.Update([[
            DELETE FROM police_mdt_logs WHERE id <= (
                SELECT id FROM (
                    SELECT id FROM police_mdt_logs ORDER BY id DESC LIMIT 1 OFFSET ?
                ) AS cutoff
            )
        ]], { LOG_KEEP })
    end
end

--- Enregistre un callback dont le succès est journalisé.
--- Le handler garde sa signature et ses valeurs de retour ; on n'écrit au journal que si
--- l'action a réellement abouti (pas de ligne pour un refus de permission).
---@param name string
---@param label string
---@param handler function
local function CbLogged(name, label, handler)
    MiscB.Cb(name, function(source, ...)
        local result = table.pack(handler(source, ...))
        local first = result[1]
        local failed = type(first) == "table" and first.success == false

        if not failed then
            local args = table.pack(...)
            logMdt(VFW.GetPlayerFromId(source), label, args[1])
        end

        return table.unpack(result, 1, result.n)
    end)
end

local function jobPermissions(jobName, grade)
    local row = MiscB.Single(
        "SELECT permissions FROM police_grade_permissions WHERE job_name = ? AND grade = ? LIMIT 1",
        { jobName, grade }
    )
    if not row then return {} end
    local decoded = VFW.DB.Decode(row.permissions, {})
    if type(decoded) ~= "table" then return {} end
    return decoded
end

--- Les 2 niveaux de grade les plus élevés du métier (set[level]=true).
---@param jobName string
---@return table<number, boolean>
local function topTwoGradeLevels(jobName)
    local job = VFW.Jobs and VFW.Jobs[jobName]
    if not job or type(job.grades) ~= "table" then return {} end

    local levels = {}
    local seen = {}
    for _, grade in pairs(job.grades) do
        local level = tonumber(grade.grade) or 0
        if not seen[level] then
            seen[level] = true
            levels[#levels + 1] = level
        end
    end
    table.sort(levels, function(a, b) return a > b end)

    local set = {}
    for i = 1, math.min(2, #levels) do
        set[levels[i]] = true
    end
    return set
end

--- Catalogue MDT police (catégorie → clés). Catégorie « Tablette » = gestion patrouilles.
local MDT_PERM_CATALOG <const> = {
    { name = "police_mdt_access", label = "Accès au MDT", category = "Général" },
    { name = "manage_mdt_permissions", label = "Gérer les permissions MDT", category = "Général" },
    { name = "search_citizens", label = "Recherche de citoyens", category = "Navigation" },
    { name = "search_vehicles", label = "Recherche de véhicules", category = "Navigation" },
    { name = "view_officers", label = "Voir les officiers en service", category = "Navigation" },
    { name = "manage_announcements", label = "Gérer les annonces", category = "Dashboard" },
    { name = "manage_wanted_citizens", label = "Gérer les avis de recherche", category = "Dashboard" },
    { name = "manage_wanted_vehicles", label = "Gérer les véhicules recherchés", category = "Dashboard" },
    { name = "access_prison", label = "Accès gestion des prisonniers", category = "Outils" },
    { name = "access_cameras", label = "Accès vidéosurveillance", category = "Outils" },
    { name = "access_dossiers", label = "Accès aux dossiers", category = "Outils" },
    { name = "access_units", label = "Accès gestion des unités", category = "Outils" },
    { name = "access_bracelets", label = "Accès suivi des bracelets", category = "Outils" },
    { name = "view_logs", label = "Accès aux logs MDT", category = "Outils" },
    { name = "access_circulation", label = "Accès circulation", category = "Outils" },
    { name = "manage_records", label = "Créer des rapports et PV", category = "Actions" },
    { name = "edit_code_penal", label = "Éditer le code pénal", category = "Actions" },
    { name = "manage_fines", label = "Émettre des amendes", category = "Actions" },
    { name = "manage_wanted_notices", label = "Émettre des avis de recherche", category = "Actions" },
    { name = "manage_ppa", label = "Gérer les PPA", category = "Actions" },
    { name = "delete_edit_records", label = "Supprimer / Modifier des dossiers", category = "Actions" },
    { name = "manage_patrols", label = "Gérer les effectifs des patrouilles", category = "Tablette" },
}

--- Défauts soft quand la clé n'est pas encore en base.
---@param key string
---@param isBoss boolean
---@param gradeLevel number|nil
---@param topTwo table<number, boolean>|nil
---@return boolean
local function mdtPermDefault(key, isBoss, gradeLevel, topTwo)
    if key == "manage_patrols" then
        return topTwo and gradeLevel and topTwo[gradeLevel] == true or false
    end
    if key == "manage_mdt_permissions" then
        return isBoss == true
    end
    if key == "police_mdt_access" then
        return true
    end
    return isBoss == true
end

--- Construit la liste { name, label, category, enabled } pour la page Permissions MDT.
---@param _jobType string
---@param saved table|nil map clé -> bool
---@param isBoss boolean|nil
---@param gradeLevel number|nil
---@param topTwo table<number, boolean>|nil
---@return table
function VFW.BuildMdtPermissions(_jobType, saved, isBoss, gradeLevel, topTwo)
    saved = type(saved) == "table" and saved or {}
    local out = {}
    for i = 1, #MDT_PERM_CATALOG do
        local def = MDT_PERM_CATALOG[i]
        local enabled
        if saved[def.name] ~= nil then
            enabled = saved[def.name] == true
        else
            enabled = mdtPermDefault(def.name, isBoss == true, gradeLevel, topTwo)
        end
        out[i] = {
            name = def.name,
            label = def.label,
            category = def.category,
            enabled = enabled,
        }
    end
    return out
end

---@param xPlayer table
---@param key string
---@return boolean
local function hasMdtPerm(xPlayer, key)
    if not xPlayer or type(key) ~= "string" then return false end
    local jobName = MiscB.JobName(xPlayer)
    local grade = MiscB.GradeLevel(xPlayer)
    local perms = jobPermissions(jobName, grade)
    if perms[key] ~= nil then
        return perms[key] == true
    end
    return mdtPermDefault(key, MiscB.IsBoss(xPlayer), grade, topTwoGradeLevels(jobName))
end

---@param xPlayer table
---@return table
local function resolvedPlayerPermissions(xPlayer)
    local jobName = MiscB.JobName(xPlayer)
    local grade = MiscB.GradeLevel(xPlayer)
    local saved = jobPermissions(jobName, grade)
    local topTwo = topTwoGradeLevels(jobName)
    local isBoss = MiscB.IsBoss(xPlayer) == true
    local out = {}
    for i = 1, #MDT_PERM_CATALOG do
        local name = MDT_PERM_CATALOG[i].name
        if saved[name] ~= nil then
            out[name] = saved[name] == true
        else
            out[name] = mdtPermDefault(name, isBoss, grade, topTwo)
        end
    end
    return out
end

MiscB.Cb("police:getPlayerPermissions", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end
    return resolvedPlayerPermissions(xPlayer)
end)

-- La page « Permissions MDT » affiche une carte par grade du métier et attend, pour chacun,
-- { grade, name, label, isBoss, permissions = [{ name, label, category, enabled }] }.
---@param jobName string
---@return table
local function gradePermissionCards(jobName)
    local job = VFW.Jobs and VFW.Jobs[jobName]
    if not job or type(job.grades) ~= "table" then return {} end

    local saved = {}
    local rows = MiscB.Query(
        "SELECT grade, permissions FROM police_grade_permissions WHERE job_name = ?",
        { jobName }
    )
    for i = 1, #rows do
        local decoded = VFW.DB.Decode(rows[i].permissions, {})
        saved[tonumber(rows[i].grade) or 0] = type(decoded) == "table" and decoded or {}
    end

    local grades = {}
    for _, grade in pairs(job.grades) do
        grades[#grades + 1] = grade
    end
    table.sort(grades, function(a, b) return (tonumber(a.grade) or 0) < (tonumber(b.grade) or 0) end)

    local topTwo = topTwoGradeLevels(jobName)
    local cards = {}
    for i = 1, #grades do
        local grade = grades[i]
        local level = tonumber(grade.grade) or 0
        local isBoss = grade.isBoss == true or grade.is_boss == true or grade.is_boss == 1

        cards[i] = {
            grade = level,
            name = grade.name,
            label = grade.label or grade.name,
            isBoss = isBoss,
            permissions = VFW.BuildMdtPermissions("police", saved[level], isBoss, level, topTwo),
        }
    end

    return cards
end

local function canEditMdtPermissions(xPlayer)
    if not xPlayer then return false end
    if MiscB.IsBoss(xPlayer) then return true end
    return hasMdtPerm(xPlayer, "manage_mdt_permissions")
end

MiscB.Cb("police:getGradesPermissions", function(source)
    local xPlayer = officer(source)
    if not xPlayer or not canEditMdtPermissions(xPlayer) then return {} end

    return gradePermissionCards(MiscB.JobName(xPlayer))
end)

CbLogged("police:updateGradePermissions", "Permissions de grade modifiées", function(source, data)
    local xPlayer = officer(source)
    if not xPlayer or not canEditMdtPermissions(xPlayer) then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local grade = MiscB.ToInt(data.grade or data.gradeId, 0, 99)
    if grade == nil or type(data.permissions) ~= "table" then return { success = false } end

    local jobName = MiscB.JobName(xPlayer)
    local perms = jobPermissions(jobName, grade)
    for key, value in pairs(data.permissions) do perms[key] = value == true end

    MiscB.Update([[
        INSERT INTO police_grade_permissions (job_name, grade, permissions) VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE permissions = VALUES(permissions)
    ]], { jobName, grade, VFW.DB.Encode(perms) })

    return { success = true }
end)

local function resolveMugshotUrl(shot)
    if type(shot) ~= "string" or shot == "" then return "" end
    if shot:match("^data:") or shot:match("^https?://") or shot:match("^nui://") then
        return shot
    end
    if VFW.CdnUrl then
        local ok, url = pcall(VFW.CdnUrl, shot)
        if ok and type(url) == "string" and url ~= "" then return url end
    end
    return shot
end

MiscB.Cb("vfw:server:getMugshot", function(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return "" end
    return resolveMugshotUrl(xPlayer.mugshot or "")
end)

local function citizenRow(row)
    return {
        identifier = row.identifier,
        firstname = row.firstname,
        lastname = row.lastname,
        name = ("%s %s"):format(row.firstname or "", row.lastname or ""),
        dateofbirth = row.dateofbirth,
        sex = row.sex,
        height = row.height,
        phone = row.phone,
        address = row.address,
        mugshot = resolveMugshotUrl(row.mugshot),
        job = row.job,
    }
end

MiscB.Cb("police:getAllCitizens", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local limit = 200
    if type(data) == "table" and MiscB.ToInt(data.limit, 1, 500) then
        limit = MiscB.ToInt(data.limit, 1, 500)
    end

    local rows = MiscB.Query([[
        SELECT c.identifier, c.firstname, c.lastname, c.dateofbirth, c.sex, c.height,
               p.phone, c.address, c.mugshot, c.job
        FROM characters c LEFT JOIN character_phones p ON p.identifier = c.identifier
        ORDER BY c.lastname ASC, c.firstname ASC LIMIT ]] .. limit, {})

    local out = {}
    for i = 1, #rows do out[#out + 1] = citizenRow(rows[i]) end
    return out
end)

MiscB.Cb("police:searchCitizens", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local term = type(data) == "table" and MiscB.Str(data.search or data.query or data.name, 64) or MiscB.Str(data, 64)
    if not term or term == "" then return {} end

    local like = "%" .. term .. "%"
    local rows = MiscB.Query([[
        SELECT c.identifier, c.firstname, c.lastname, c.dateofbirth, c.sex, c.height,
               p.phone, c.address, c.mugshot, c.job
        FROM characters c LEFT JOIN character_phones p ON p.identifier = c.identifier
        WHERE c.firstname LIKE ? OR c.lastname LIKE ? OR CONCAT(c.firstname, ' ', c.lastname) LIKE ? OR p.phone LIKE ?
        ORDER BY c.lastname ASC LIMIT 100
    ]], { like, like, like, like })

    local out = {}
    for i = 1, #rows do out[#out + 1] = citizenRow(rows[i]) end
    return out
end)

MiscB.Cb("police:getCitizenProfile", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local identifier = citizenIdentifier(data)
    if not identifier then return {} end

    local row = MiscB.Single([[
        SELECT c.identifier, c.firstname, c.lastname, c.dateofbirth, c.sex, c.height,
               p.phone, c.address, c.mugshot, c.job, c.job_grade
        FROM characters c LEFT JOIN character_phones p ON p.identifier = c.identifier
        WHERE c.identifier = ? LIMIT 1
    ]], { identifier })
    if not row then return {} end

    local profile = citizenRow(row)
    local jobName = row.job
    local online = VFW.GetPlayerFromIdentifier(identifier)
    if online and online.job then
        jobName = online.job.name or jobName
        profile.job = jobName
        profile.job_label = online.job.label or jobName
        profile.grade = online.job.grade
        profile.grade_label = online.job.grade_label or ""
    else
        local jobDef = jobName and VFW.Jobs and VFW.Jobs[jobName]
        profile.job_label = (jobDef and jobDef.label) or jobName or "—"
        local gradeLevel = tonumber(row.job_grade) or 0
        local g = jobDef and jobDef.grades and (jobDef.grades[gradeLevel] or jobDef.grades[tostring(gradeLevel)])
        profile.grade = gradeLevel
        profile.grade_label = g and (g.label or g.name) or ""
    end
    profile.photo = row.mugshot
    profile.vehicles = MiscB.Query(
        "SELECT plate, vehName AS model, stored, pounded FROM owned_vehicles WHERE owner = ? LIMIT 100",
        { identifier }
    )
    profile.fines = MiscB.Query(
        "SELECT id, offense, amount, status, created_at FROM police_fines WHERE target_identifier = ? ORDER BY id DESC LIMIT 50",
        { identifier }
    )
    profile.records = MiscB.Query([[
        SELECT id, record_type, title, author_name, created_at FROM police_records
        WHERE citizen_identifier = ? ORDER BY id DESC LIMIT 100
    ]], { identifier })
    profile.ppa = MiscB.Single("SELECT identifier FROM police_ppa WHERE identifier = ? LIMIT 1", { identifier }) ~= nil
    profile.hasPPA = profile.ppa
    local wanted = MiscB.Single(
        "SELECT id, reason FROM police_wanted_notices WHERE citizen_identifier = ? ORDER BY id DESC LIMIT 1",
        { identifier }
    )
    profile.wanted = wanted ~= nil
    profile.wanted_reason = wanted and wanted.reason or nil
    profile.online = online ~= nil

    return profile
end)

MiscB.Cb("police:searchVehicles", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local term = type(data) == "table" and MiscB.Str(data.search or data.plate or data.query, 32) or MiscB.Str(data, 32)
    if not term or term == "" then return {} end

    local like = "%" .. term .. "%"
    local rows = MiscB.Query([[
        SELECT v.plate, v.vehName AS model, v.stored, v.pounded,
               c.firstname, c.lastname, c.dateofbirth, c.mugshot,
               v.owner AS identifier, p.phone
        FROM owned_vehicles v
        LEFT JOIN characters c ON c.identifier = v.owner
        LEFT JOIN character_phones p ON p.identifier = v.owner
        WHERE v.plate LIKE ? OR c.firstname LIKE ? OR c.lastname LIKE ?
        ORDER BY v.plate ASC LIMIT 100
    ]], { like, like, like })

    for i = 1, #rows do
        local ident = rows[i].identifier
        local shot = rows[i].mugshot or ""
        local online = ident and VFW.GetPlayerFromIdentifier(ident) or nil
        if online and online.mugshot and online.mugshot ~= "" then
            shot = online.mugshot
        end
        if type(shot) == "string" and shot ~= ""
            and not shot:match("^data:")
            and not shot:match("^https?://")
            and not shot:match("^nui://")
            and VFW.CdnUrl then
            local ok, url = pcall(VFW.CdnUrl, shot)
            if ok and type(url) == "string" and url ~= "" then shot = url end
        end
        rows[i].owner = {
            identifier = ident,
            firstname = rows[i].firstname,
            lastname = rows[i].lastname,
            name = ("%s %s"):format(rows[i].firstname or "", rows[i].lastname or ""),
            dateofbirth = rows[i].dateofbirth,
            phone = rows[i].phone,
            mugshot = shot,
            photo = shot,
        }
        rows[i].mugshot = shot
        rows[i].photo = shot
    end
    return rows
end)

MiscB.Cb("police:checkCitizenIdentifier", function(source, serverId, identifier)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return false end

    local target = tonumber(serverId)
    local ident = MiscB.Str(identifier, 80)
    if not target or not ident then return false end

    local xTarget = VFW.GetPlayerFromId(target)
    if not xTarget then return false end
    return xTarget.identifier == ident
end)

MiscB.Cb("police:resolveMatricule", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return nil end

    local matricule = type(data) == "table" and MiscB.Str(data.matricule, 32) or MiscB.Str(data, 32)
    if not matricule then return nil end

    local row = MiscB.Single([[
        SELECT m.identifier, m.matricule, m.job_name, c.firstname, c.lastname
        FROM police_matricules m LEFT JOIN characters c ON c.identifier = m.identifier
        WHERE m.matricule = ? LIMIT 1
    ]], { matricule })
    if not row then return nil end

    return {
        identifier = row.identifier,
        matricule = row.matricule,
        job = row.job_name,
        name = ("%s %s"):format(row.firstname or "", row.lastname or ""),
    }
end)

MiscB.Cb("police:getOfficers", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local job = MiscB.JobName(xPlayer)
    if not job or job == "" then return {} end

    local jobDef = VFW.Jobs and VFW.Jobs[job]
    local rows = MiscB.Query([[
        SELECT c.identifier, c.firstname, c.lastname, c.job, c.job_grade, m.matricule
        FROM characters c
        LEFT JOIN police_matricules m ON m.identifier = c.identifier
        WHERE c.job = ?
        ORDER BY c.job_grade DESC, c.lastname ASC
        LIMIT 300
    ]], { job }) or {}

    for i = 1, #rows do
        local okRow, errRow = pcall(function()
            local gradeLevel = tonumber(rows[i].job_grade) or 0
            local onlinePlayer = VFW.GetPlayerFromIdentifier(rows[i].identifier)
            local gradeLabel = tostring(gradeLevel)

            if onlinePlayer and onlinePlayer.job then
                gradeLevel = tonumber(onlinePlayer.job.grade) or gradeLevel
                gradeLabel = onlinePlayer.job.grade_label or gradeLabel
                local okDuty, onDuty = pcall(function()
                    return MiscB.OnDuty and MiscB.OnDuty(onlinePlayer) == true
                end)
                rows[i].onDuty = okDuty and onDuty or false
                rows[i].serverId = onlinePlayer.source
                if type(playerUnits) == "table" then
                    rows[i].unitId = playerUnits[onlinePlayer.source]
                end
            else
                local g = jobDef and jobDef.grades and (jobDef.grades[gradeLevel] or jobDef.grades[tostring(gradeLevel)])
                if g then gradeLabel = g.label or g.name or gradeLabel end
                rows[i].onDuty = false
            end

            if (not rows[i].grade_label or rows[i].grade_label == "") and jobDef and jobDef.grades then
                local g2 = jobDef.grades[gradeLevel] or jobDef.grades[tostring(gradeLevel)]
                if g2 then gradeLabel = g2.label or g2.name or gradeLabel end
            end

            rows[i].grade = gradeLevel
            rows[i].grade_label = rows[i].grade_label or gradeLabel
            if onlinePlayer and onlinePlayer.job and onlinePlayer.job.grade_label then
                rows[i].grade_label = onlinePlayer.job.grade_label
            end
            rows[i].name = ("%s %s"):format(rows[i].firstname or "", rows[i].lastname or "")
            rows[i].online = onlinePlayer ~= nil
        end)
        if not okRow then
            rows[i].name = ("%s %s"):format(rows[i].firstname or "", rows[i].lastname or "")
            rows[i].grade_label = tostring(rows[i].job_grade or "")
            rows[i].online = false
            rows[i].onDuty = false
        end
    end

    return rows
end)

MiscB.Cb("police:getMagistrates", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local rows = MiscB.Query([[
        SELECT identifier, firstname, lastname, job, job_grade FROM characters
        WHERE job IN ('justice', 'doj', 'juge', 'avocat') ORDER BY job_grade DESC LIMIT 100
    ]], {})

    for i = 1, #rows do
        rows[i].name = ("%s %s"):format(rows[i].firstname or "", rows[i].lastname or "")
    end
    return rows
end)

local function normalizeSeverity(raw)
    local s = tostring(raw or ""):lower()
    if s == "crime" or s == "felony" then return "crime" end
    if s == "major" or s == "delit_majeur" or s == "délit_majeur" or s == "delit majeur" then return "major" end
    if s == "minor" or s == "delit_mineur" or s == "délit_mineur" or s == "delit mineur" then return "minor" end
    return "minor"
end

local function enrichCasierRecord(row)
    local data = type(row.data) == "table" and row.data or VFW.DB.Decode(row.data, {})
    row.data = data
    row.severity = normalizeSeverity(data.severity or data.gravity or data.level)
    row.severity_label = row.severity == "crime" and "Crime"
        or (row.severity == "major" and "Délit majeur" or "Délit mineur")
    row.status = tostring(data.status or "active"):lower()
    if row.status ~= "sealed" and row.status ~= "expunged" then row.status = "active" end
    row.jail_time = tonumber(data.jail_time or data.jailMonths or data.months) or 0
    row.charges = data.charges or ""
    row.location = data.location or ""
    row.officers = data.officers or row.author_name or ""
    row.date = data.date or row.created_at
    return row
end

local function normalizeIntervPriority(raw)
    local s = tostring(raw or ""):lower()
    if s == "high" or s == "urgent" or s == "haute" then return "high" end
    if s == "low" or s == "basse" then return "low" end
    return "normal"
end

local function normalizeIntervCategory(raw)
    local s = tostring(raw or ""):lower()
    if s == "backup" or s == "renfort" then return "backup" end
    if s == "traffic" or s == "circulation" then return "traffic" end
    if s == "patrol" or s == "patrouille" then return "patrol" end
    if s == "call" or s == "appel" then return "call" end
    if s == "other" or s == "autre" then return "other" end
    return "call"
end

local function enrichInterventionRecord(row)
    local data = type(row.data) == "table" and row.data or VFW.DB.Decode(row.data, {})
    row.data = data
    row.priority = normalizeIntervPriority(data.priority)
    row.priority_label = row.priority == "high" and "Urgent"
        or (row.priority == "low" and "Basse" or "Normale")
    row.category = normalizeIntervCategory(data.category or data.type)
    row.category_label = ({
        call = "Appel",
        backup = "Renfort",
        traffic = "Circulation",
        patrol = "Patrouille",
        other = "Autre",
    })[row.category] or "Appel"
    row.status = tostring(data.status or "open"):lower()
    if row.status ~= "closed" and row.status ~= "archived" then row.status = "open" end
    row.status_label = row.status == "closed" and "Clôturé"
        or (row.status == "archived" and "Archivé" or "Ouvert")
    row.location = data.location or ""
    row.officers = data.officers or row.author_name or ""
    row.units = data.units or ""
    row.outcome = data.outcome or ""
    row.persons = data.persons or data.involved or ""
    row.date = data.date or row.created_at
    return row
end

local function enrichArrestRecord(row)
    local data = type(row.data) == "table" and row.data or VFW.DB.Decode(row.data, {})
    row.data = data
    row.status = tostring(data.status or "open"):lower()
    if row.status ~= "closed" and row.status ~= "archived" then row.status = "open" end
    row.status_label = row.status == "closed" and "Clôturé"
        or (row.status == "archived" and "Archivé" or "Ouvert")
    row.jail_time = tonumber(data.jail_time or data.jailMonths or data.months) or 0
    row.charges = data.charges or ""
    row.location = data.location or ""
    row.witnesses = data.witnesses or ""
    row.officers = data.officers or row.author_name or ""
    row.date = data.date or row.created_at
    return row
end

local function enrichComplaintRecord(row)
    local data = type(row.data) == "table" and row.data or VFW.DB.Decode(row.data, {})
    row.data = data
    row.status = tostring(data.status or "open"):lower()
    if row.status ~= "closed" and row.status ~= "archived" and row.status ~= "rejected" then
        row.status = "open"
    end
    row.status_label = row.status == "closed" and "Classée"
        or (row.status == "archived" and "Archivée"
        or (row.status == "rejected" and "Rejetée" or "Ouverte"))
    row.plaintiffs = data.plaintiffs or data.plaintiff or ""
    row.witnesses = data.witnesses or ""
    row.location = data.location or ""
    row.officers = data.officers or row.author_name or ""
    row.date = data.date or row.created_at
    row.sort_key = tostring(row.plaintiffs ~= "" and row.plaintiffs or row.title or ""):lower()
    return row
end

local function enrichDepositionRecord(row)
    local data = type(row.data) == "table" and row.data or VFW.DB.Decode(row.data, {})
    row.data = data
    row.status = tostring(data.status or "open"):lower()
    if row.status ~= "closed" and row.status ~= "archived" then row.status = "open" end
    row.status_label = row.status == "closed" and "Clôturée"
        or (row.status == "archived" and "Archivée" or "Ouverte")
    row.location = data.location or ""
    row.officers = data.officers or row.author_name or ""
    row.date = data.date or row.created_at
    return row
end

local function insertRecord(xPlayer, recordType, data)
    local identifier = citizenIdentifier(data)
    if not identifier then return nil end

    local citizen = MiscB.Single("SELECT firstname, lastname FROM characters WHERE identifier = ? LIMIT 1", { identifier })
    local citizenName = citizen and ("%s %s"):format(citizen.firstname or "", citizen.lastname or "") or ""

    if recordType == "criminal_record" and type(data) == "table" then
        data.severity = normalizeSeverity(data.severity)
        data.status = tostring(data.status or "active"):lower()
        if data.status ~= "sealed" and data.status ~= "expunged" then data.status = "active" end
        data.jail_time = tonumber(data.jail_time) or 0
    end

    if recordType == "intervention_report" and type(data) == "table" then
        data.priority = normalizeIntervPriority(data.priority)
        data.category = normalizeIntervCategory(data.category or data.type)
        data.status = tostring(data.status or "open"):lower()
        if data.status ~= "closed" and data.status ~= "archived" then data.status = "open" end
    end

    if recordType == "arrest_report" and type(data) == "table" then
        data.status = tostring(data.status or "open"):lower()
        if data.status ~= "closed" and data.status ~= "archived" then data.status = "open" end
        data.jail_time = tonumber(data.jail_time) or 0
    end

    if recordType == "complaint" and type(data) == "table" then
        data.status = tostring(data.status or "open"):lower()
        if data.status ~= "closed" and data.status ~= "archived" and data.status ~= "rejected" then
            data.status = "open"
        end
        data.plaintiffs = MiscB.Str(data.plaintiffs or data.plaintiff, 190) or ""
    end

    if recordType == "deposition" and type(data) == "table" then
        data.status = tostring(data.status or "open"):lower()
        if data.status ~= "closed" and data.status ~= "archived" then data.status = "open" end
    end

    return MiscB.Insert([[
        INSERT INTO police_records (record_type, citizen_identifier, citizen_name, author_identifier,
            author_name, job_name, title, content, data, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    ]], {
        recordType, identifier, citizenName,
        xPlayer.identifier, MiscB.CharName(xPlayer), MiscB.JobName(xPlayer) or "",
        MiscB.Str(data.title, 190) or "",
        MiscB.Str(data.content or data.description or data.text, 6000) or "",
        VFW.DB.Encode(data),
    })
end

local function fetchRecords(recordType, identifier)
    local rows = MiscB.Query([[
        SELECT id, record_type, citizen_identifier, citizen_name, author_identifier, author_name,
               job_name, title, content, data, created_at
        FROM police_records WHERE record_type = ? AND citizen_identifier = ?
        ORDER BY id DESC LIMIT 200
    ]], { recordType, identifier })

    for i = 1, #rows do
        if recordType == "criminal_record" then
            enrichCasierRecord(rows[i])
        elseif recordType == "intervention_report" then
            enrichInterventionRecord(rows[i])
        elseif recordType == "arrest_report" then
            enrichArrestRecord(rows[i])
        elseif recordType == "complaint" then
            enrichComplaintRecord(rows[i])
        elseif recordType == "deposition" then
            enrichDepositionRecord(rows[i])
        else
            rows[i].data = VFW.DB.Decode(rows[i].data, {})
        end
    end

    if recordType == "complaint" then
        table.sort(rows, function(a, b)
            local pa = tostring(a.plaintiffs or a.title or ""):lower()
            local pb = tostring(b.plaintiffs or b.title or ""):lower()
            if pa == pb then
                return tostring(a.title or ""):lower() < tostring(b.title or ""):lower()
            end
            return pa < pb
        end)
    end
    return rows
end

local function buildCasierSummary(records)
    local summary = {
        total = 0,
        active = 0,
        sealed = 0,
        minor = 0,
        major = 0,
        crime = 0,
        jailMonths = 0,
    }
    for i = 1, #records do
        local r = records[i]
        summary.total = summary.total + 1
        if r.status == "sealed" or r.status == "expunged" then
            summary.sealed = summary.sealed + 1
        else
            summary.active = summary.active + 1
            if r.severity == "crime" then summary.crime = summary.crime + 1
            elseif r.severity == "major" then summary.major = summary.major + 1
            else summary.minor = summary.minor + 1 end
            summary.jailMonths = summary.jailMonths + (tonumber(r.jail_time) or 0)
        end
    end
    return summary
end

MiscB.Cb("police:getCasier", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false, records = {}, summary = {} } end
    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false, records = {}, summary = {} } end

    local records = fetchRecords("criminal_record", identifier)
    local citizen = MiscB.Single("SELECT firstname, lastname, dateofbirth, mugshot FROM characters WHERE identifier = ? LIMIT 1", { identifier })
    return {
        success = true,
        identifier = identifier,
        citizen = citizen and {
            identifier = identifier,
            firstname = citizen.firstname,
            lastname = citizen.lastname,
            name = ("%s %s"):format(citizen.firstname or "", citizen.lastname or ""),
            dateofbirth = citizen.dateofbirth,
            mugshot = citizen.mugshot,
            photo = citizen.mugshot,
        } or nil,
        records = records,
        summary = buildCasierSummary(records),
    }
end)

CbLogged("police:setCasierStatus", "Statut casier modifié", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local id = MiscB.ToInt(data.id or data.recordId, 1)
    local status = tostring(data.status or ""):lower()
    if not id then return { success = false } end
    if status ~= "active" and status ~= "sealed" and status ~= "expunged" then
        return { success = false, message = "Statut invalide." }
    end

    local row = MiscB.Single("SELECT id, author_identifier, data, record_type FROM police_records WHERE id = ? LIMIT 1", { id })
    if not row or row.record_type ~= "criminal_record" then return { success = false } end

    local canEdit = row.author_identifier == xPlayer.identifier
        or MiscB.IsBoss(xPlayer)
        or hasMdtPerm(xPlayer, "manage_records")
    if not canEdit then
        return { success = false, message = "Permission insuffisante." }
    end

    local payload = VFW.DB.Decode(row.data, {})
    payload.status = status
    MiscB.Update("UPDATE police_records SET data = ?, updated_at = NOW() WHERE id = ?", {
        VFW.DB.Encode(payload), id,
    })
    return { success = true, id = id, status = status }
end)

local function buildInterventionSummary(records)
    local summary = {
        total = 0,
        open = 0,
        closed = 0,
        archived = 0,
        high = 0,
        normal = 0,
        low = 0,
    }
    for i = 1, #records do
        local r = records[i]
        summary.total = summary.total + 1
        if r.status == "closed" then summary.closed = summary.closed + 1
        elseif r.status == "archived" then summary.archived = summary.archived + 1
        else summary.open = summary.open + 1 end
        if r.priority == "high" then summary.high = summary.high + 1
        elseif r.priority == "low" then summary.low = summary.low + 1
        else summary.normal = summary.normal + 1 end
    end
    return summary
end

MiscB.Cb("police:getIntervention", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false, records = {}, summary = {} } end
    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false, records = {}, summary = {} } end

    local records = fetchRecords("intervention_report", identifier)
    local citizen = MiscB.Single("SELECT firstname, lastname, dateofbirth, mugshot FROM characters WHERE identifier = ? LIMIT 1", { identifier })
    return {
        success = true,
        identifier = identifier,
        citizen = citizen and {
            identifier = identifier,
            firstname = citizen.firstname,
            lastname = citizen.lastname,
            name = ("%s %s"):format(citizen.firstname or "", citizen.lastname or ""),
            dateofbirth = citizen.dateofbirth,
            mugshot = citizen.mugshot,
            photo = citizen.mugshot,
        } or nil,
        records = records,
        summary = buildInterventionSummary(records),
    }
end)

CbLogged("police:setInterventionStatus", "Statut intervention modifié", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local id = MiscB.ToInt(data.id or data.recordId, 1)
    local status = tostring(data.status or ""):lower()
    if not id then return { success = false } end
    if status ~= "open" and status ~= "closed" and status ~= "archived" then
        return { success = false, message = "Statut invalide." }
    end

    local row = MiscB.Single("SELECT id, author_identifier, data, record_type FROM police_records WHERE id = ? LIMIT 1", { id })
    if not row or row.record_type ~= "intervention_report" then return { success = false } end

    local canEdit = row.author_identifier == xPlayer.identifier
        or MiscB.IsBoss(xPlayer)
        or hasMdtPerm(xPlayer, "manage_records")
    if not canEdit then
        return { success = false, message = "Permission insuffisante." }
    end

    local payload = VFW.DB.Decode(row.data, {})
    payload.status = status
    MiscB.Update("UPDATE police_records SET data = ?, updated_at = NOW() WHERE id = ?", {
        VFW.DB.Encode(payload), id,
    })
    return { success = true, id = id, status = status }
end)

local function buildArrestSummary(records)
    local summary = { total = 0, open = 0, closed = 0, archived = 0, jailMonths = 0 }
    for i = 1, #records do
        local r = records[i]
        summary.total = summary.total + 1
        if r.status == "closed" then summary.closed = summary.closed + 1
        elseif r.status == "archived" then summary.archived = summary.archived + 1
        else summary.open = summary.open + 1 end
        summary.jailMonths = summary.jailMonths + (tonumber(r.jail_time) or 0)
    end
    return summary
end

local function buildComplaintSummary(records)
    local summary = { total = 0, open = 0, closed = 0, archived = 0, rejected = 0 }
    for i = 1, #records do
        local r = records[i]
        summary.total = summary.total + 1
        if r.status == "closed" then summary.closed = summary.closed + 1
        elseif r.status == "archived" then summary.archived = summary.archived + 1
        elseif r.status == "rejected" then summary.rejected = summary.rejected + 1
        else summary.open = summary.open + 1 end
    end
    return summary
end

local function dossierCitizenPayload(identifier)
    local citizen = MiscB.Single("SELECT firstname, lastname, dateofbirth, mugshot FROM characters WHERE identifier = ? LIMIT 1", { identifier })
    if not citizen then return nil end
    return {
        identifier = identifier,
        firstname = citizen.firstname,
        lastname = citizen.lastname,
        name = ("%s %s"):format(citizen.firstname or "", citizen.lastname or ""),
        dateofbirth = citizen.dateofbirth,
        mugshot = citizen.mugshot,
        photo = citizen.mugshot,
    }
end

MiscB.Cb("police:getArrest", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false, records = {}, summary = {} } end
    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false, records = {}, summary = {} } end
    local records = fetchRecords("arrest_report", identifier)
    return {
        success = true,
        identifier = identifier,
        citizen = dossierCitizenPayload(identifier),
        records = records,
        summary = buildArrestSummary(records),
    }
end)

CbLogged("police:setArrestStatus", "Statut arrestation modifié", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end
    local id = MiscB.ToInt(data.id or data.recordId, 1)
    local status = tostring(data.status or ""):lower()
    if not id then return { success = false } end
    if status ~= "open" and status ~= "closed" and status ~= "archived" then
        return { success = false, message = "Statut invalide." }
    end
    local row = MiscB.Single("SELECT id, author_identifier, data, record_type FROM police_records WHERE id = ? LIMIT 1", { id })
    if not row or row.record_type ~= "arrest_report" then return { success = false } end
    local canEdit = row.author_identifier == xPlayer.identifier
        or MiscB.IsBoss(xPlayer)
        or hasMdtPerm(xPlayer, "manage_records")
    if not canEdit then return { success = false, message = "Permission insuffisante." } end
    local payload = VFW.DB.Decode(row.data, {})
    payload.status = status
    MiscB.Update("UPDATE police_records SET data = ?, updated_at = NOW() WHERE id = ?", {
        VFW.DB.Encode(payload), id,
    })
    return { success = true, id = id, status = status }
end)

MiscB.Cb("police:getComplaint", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false, records = {}, summary = {} } end
    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false, records = {}, summary = {} } end
    local records = fetchRecords("complaint", identifier)
    return {
        success = true,
        identifier = identifier,
        citizen = dossierCitizenPayload(identifier),
        records = records,
        summary = buildComplaintSummary(records),
    }
end)

CbLogged("police:setComplaintStatus", "Statut plainte modifié", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end
    local id = MiscB.ToInt(data.id or data.recordId, 1)
    local status = tostring(data.status or ""):lower()
    if not id then return { success = false } end
    if status ~= "open" and status ~= "closed" and status ~= "archived" and status ~= "rejected" then
        return { success = false, message = "Statut invalide." }
    end
    local row = MiscB.Single("SELECT id, author_identifier, data, record_type FROM police_records WHERE id = ? LIMIT 1", { id })
    if not row or row.record_type ~= "complaint" then return { success = false } end
    local canEdit = row.author_identifier == xPlayer.identifier
        or MiscB.IsBoss(xPlayer)
        or hasMdtPerm(xPlayer, "manage_records")
    if not canEdit then return { success = false, message = "Permission insuffisante." } end
    local payload = VFW.DB.Decode(row.data, {})
    payload.status = status
    MiscB.Update("UPDATE police_records SET data = ?, updated_at = NOW() WHERE id = ?", {
        VFW.DB.Encode(payload), id,
    })
    return { success = true, id = id, status = status }
end)

local function buildDepositionSummary(records)
    local summary = { total = 0, open = 0, closed = 0, archived = 0 }
    for i = 1, #records do
        local r = records[i]
        summary.total = summary.total + 1
        if r.status == "closed" then summary.closed = summary.closed + 1
        elseif r.status == "archived" then summary.archived = summary.archived + 1
        else summary.open = summary.open + 1 end
    end
    return summary
end

MiscB.Cb("police:getDeposition", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false, records = {}, summary = {} } end
    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false, records = {}, summary = {} } end
    local records = fetchRecords("deposition", identifier)
    return {
        success = true,
        identifier = identifier,
        citizen = dossierCitizenPayload(identifier),
        records = records,
        summary = buildDepositionSummary(records),
    }
end)

CbLogged("police:setDepositionStatus", "Statut déposition modifié", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end
    local id = MiscB.ToInt(data.id or data.recordId, 1)
    local status = tostring(data.status or ""):lower()
    if not id then return { success = false } end
    if status ~= "open" and status ~= "closed" and status ~= "archived" then
        return { success = false, message = "Statut invalide." }
    end
    local row = MiscB.Single("SELECT id, author_identifier, data, record_type FROM police_records WHERE id = ? LIMIT 1", { id })
    if not row or row.record_type ~= "deposition" then return { success = false } end
    local canEdit = row.author_identifier == xPlayer.identifier
        or MiscB.IsBoss(xPlayer)
        or hasMdtPerm(xPlayer, "manage_records")
    if not canEdit then return { success = false, message = "Permission insuffisante." } end
    local payload = VFW.DB.Decode(row.data, {})
    payload.status = status
    MiscB.Update("UPDATE police_records SET data = ?, updated_at = NOW() WHERE id = ?", {
        VFW.DB.Encode(payload), id,
    })
    return { success = true, id = id, status = status }
end)

local RECORD_CALLBACKS = {
    { get = "police:getCitizenTrafficTickets", create = "police:createTrafficTicket", type = "traffic_ticket" },
    { get = "police:getCitizenArrestReports", create = "police:createArrestReport", type = "arrest_report" },
    { get = "police:getCitizenCriminalRecords", create = "police:createCriminalRecord", type = "criminal_record" },
    { get = "police:getCitizenComplaints", create = "police:createComplaint", type = "complaint" },
    { get = "police:getCitizenDepositions", create = "police:createDeposition", type = "deposition" },
    { get = "police:getCitizenInterventionReports", create = "police:createInterventionReport", type = "intervention_report" },
    { get = "police:getCitizenSeizureReports", create = "police:createSeizureReport", type = "seizure_report" },
}

for _, entry in ipairs(RECORD_CALLBACKS) do
    MiscB.Cb(entry.get, function(source, data)
        local xPlayer = officerOrJustice(source)
        if not xPlayer then return {} end
        local identifier = citizenIdentifier(data)
        if not identifier then return {} end
        return fetchRecords(entry.type, identifier)
    end)

    MiscB.Cb(entry.create, function(source, data)
        local xPlayer = officerOrJustice(source)
        if not xPlayer then return { success = false } end
        if type(data) ~= "table" then return { success = false } end

        local id = insertRecord(xPlayer, entry.type, data)
        if not id then return { success = false, message = "Citoyen introuvable." } end
        return { success = true, id = id }
    end)
end

CbLogged("police:createCriminalRecordBatch", "Dossier créé", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local list = type(data.records) == "table" and data.records or data
    local created = 0
    for i = 1, #list do
        if type(list[i]) == "table" then
            if list[i].identifier == nil then list[i].identifier = citizenIdentifier(data) end
            if insertRecord(xPlayer, "criminal_record", list[i]) then created = created + 1 end
        end
    end

    return { success = created > 0, created = created }
end)

MiscB.Cb("police:getAuthoredCounts", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local identifier = (type(data) == "table" and MiscB.Str(data.identifier, 80)) or xPlayer.identifier
    local rows = MiscB.Query([[
        SELECT record_type, COUNT(*) AS total FROM police_records
        WHERE author_identifier = ? GROUP BY record_type
    ]], { identifier })

    local out = {}
    for i = 1, #rows do out[rows[i].record_type] = rows[i].total end
    return out
end)

MiscB.Cb("police:getAuthoredRecords", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local identifier = (type(data) == "table" and MiscB.Str(data.identifier, 80)) or xPlayer.identifier
    local recordType = type(data) == "table" and MiscB.Str(data.recordType or data.type, 48) or nil

    local rows
    if recordType and RECORD_TYPES[recordType] then
        rows = MiscB.Query([[
            SELECT id, record_type, citizen_identifier, citizen_name, title, content, created_at
            FROM police_records WHERE author_identifier = ? AND record_type = ?
            ORDER BY id DESC LIMIT 200
        ]], { identifier, recordType })
    else
        rows = MiscB.Query([[
            SELECT id, record_type, citizen_identifier, citizen_name, title, content, created_at
            FROM police_records WHERE author_identifier = ? ORDER BY id DESC LIMIT 200
        ]], { identifier })
    end
    return rows
end)

CbLogged("police:deleteRecord", "Dossier supprimé", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end

    local id = type(data) == "table" and MiscB.ToInt(data.id or data.recordId, 1) or MiscB.ToInt(data, 1)
    if not id then return { success = false } end

    local row = MiscB.Single("SELECT author_identifier FROM police_records WHERE id = ? LIMIT 1", { id })
    if not row then return { success = false } end
    if row.author_identifier ~= xPlayer.identifier and not MiscB.IsBoss(xPlayer) then
        return { success = false, message = "Vous ne pouvez pas supprimer ce document." }
    end

    MiscB.Update("DELETE FROM police_records WHERE id = ?", { id })
    return { success = true }
end)

CbLogged("police:editRecord", "Dossier modifié", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local id = MiscB.ToInt(data.id or data.recordId, 1)
    if not id then return { success = false } end

    local row = MiscB.Single("SELECT author_identifier, record_type, data FROM police_records WHERE id = ? LIMIT 1", { id })
    if not row then return { success = false } end
    if row.author_identifier ~= xPlayer.identifier and not MiscB.IsBoss(xPlayer) then
        return { success = false, message = "Vous ne pouvez pas modifier ce document." }
    end

    local payload = VFW.DB.Decode(row.data, {})
    for k, v in pairs(data) do
        if k ~= "id" and k ~= "recordId" then
            payload[k] = v
        end
    end
    if row.record_type == "criminal_record" then
        payload.severity = normalizeSeverity(payload.severity)
        payload.jail_time = tonumber(payload.jail_time) or 0
        local st = tostring(payload.status or "active"):lower()
        if st ~= "sealed" and st ~= "expunged" then st = "active" end
        payload.status = st
    elseif row.record_type == "intervention_report" then
        payload.priority = normalizeIntervPriority(payload.priority)
        payload.category = normalizeIntervCategory(payload.category or payload.type)
        local st = tostring(payload.status or "open"):lower()
        if st ~= "closed" and st ~= "archived" then st = "open" end
        payload.status = st
    elseif row.record_type == "arrest_report" then
        payload.jail_time = tonumber(payload.jail_time) or 0
        local st = tostring(payload.status or "open"):lower()
        if st ~= "closed" and st ~= "archived" then st = "open" end
        payload.status = st
    elseif row.record_type == "complaint" then
        payload.plaintiffs = MiscB.Str(payload.plaintiffs or payload.plaintiff, 190) or ""
        local st = tostring(payload.status or "open"):lower()
        if st ~= "closed" and st ~= "archived" and st ~= "rejected" then st = "open" end
        payload.status = st
    elseif row.record_type == "deposition" then
        local st = tostring(payload.status or "open"):lower()
        if st ~= "closed" and st ~= "archived" then st = "open" end
        payload.status = st
    end

    MiscB.Update([[
        UPDATE police_records SET title = ?, content = ?, data = ?, updated_at = NOW() WHERE id = ?
    ]], {
        MiscB.Str(data.title or payload.title, 190) or "",
        MiscB.Str(data.content or data.description or payload.content or payload.description, 6000) or "",
        VFW.DB.Encode(payload),
        id,
    })

    return { success = true }
end)

MiscB.Cb("police:getDossiers", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    return MiscB.Query([[
        SELECT citizen_identifier, citizen_name, COUNT(*) AS total, MAX(created_at) AS last_at
        FROM police_records GROUP BY citizen_identifier, citizen_name
        ORDER BY last_at DESC LIMIT 200
    ]], {})
end)

MiscB.Cb("police:getDossierDetail", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local identifier = citizenIdentifier(data)
    if not identifier then return {} end

    local rows = MiscB.Query([[
        SELECT id, record_type, title, content, data, author_name, created_at
        FROM police_records WHERE citizen_identifier = ? ORDER BY id DESC LIMIT 300
    ]], { identifier })

    for i = 1, #rows do rows[i].data = VFW.DB.Decode(rows[i].data, {}) end
    return { identifier = identifier, records = rows }
end)

MiscB.Cb("police:getDcpQuota", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return { current = 0, quota = 0 } end

    local total = MiscB.Scalar([[
        SELECT COUNT(*) FROM police_records
        WHERE author_identifier = ? AND WEEK(created_at) = WEEK(NOW()) AND YEAR(created_at) = YEAR(NOW())
    ]], { xPlayer.identifier }, 0)

    return { current = total, quota = 10 }
end)

MiscB.Cb("police:getMdtLogs", function(source)
    local xPlayer = officer(source)
    if not xPlayer or not MiscB.IsBoss(xPlayer) then return {} end

    return MiscB.Query([[
        SELECT id, identifier, player_name, job_name, action, details, created_at
        FROM police_mdt_logs ORDER BY id DESC LIMIT 200
    ]], {})
end)

MiscB.Cb("police:getDashboard", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local job = MiscB.JobName(xPlayer)
    local onlineOfficers = 0
    local players = MiscB.PlayersWithJobs(job)
    for i = 1, #players do
        if MiscB.OnDuty(players[i]) then onlineOfficers = onlineOfficers + 1 end
    end

    return {
        onlineOfficers = onlineOfficers,
        totalRecords = MiscB.Scalar("SELECT COUNT(*) FROM police_records", {}, 0),
        openWarrants = MiscB.Scalar("SELECT COUNT(*) FROM police_warrants WHERE status = 'open'", {}, 0),
        pendingFines = MiscB.Scalar("SELECT COUNT(*) FROM police_fines WHERE status = 'pending'", {}, 0),
        announcements = MiscB.Query([[
            SELECT id, title, content, author_name, created_at FROM police_announcements
            WHERE job_name = ? ORDER BY id DESC LIMIT 20
        ]], { job }),
        wantedNotices = MiscB.Query([[
            SELECT id, citizen_identifier AS identifier, citizen_identifier, citizen_name, citizen_name AS name,
                   reason, created_at FROM police_wanted_notices
            ORDER BY id DESC LIMIT 50
        ]], {}),
        wantedCitizens = MiscB.Query([[
            SELECT id, citizen_identifier AS identifier, citizen_identifier, citizen_name, citizen_name AS name,
                   reason, created_at FROM police_wanted_notices
            ORDER BY citizen_name ASC LIMIT 100
        ]], {}),
        wantedVehicles = MiscB.Query([[
            SELECT id, plate, reason, created_at FROM police_wanted_vehicles ORDER BY id DESC LIMIT 50
        ]], {}),
    }
end)

CbLogged("police:addAnnouncement", "Annonce publiée", function(source, data)
    local xPlayer = officer(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local title = MiscB.Str(data.title, 190)
    local content = MiscB.Str(data.content or data.message, 4000)
    if not title or not content then return { success = false } end

    local id = MiscB.Insert([[
        INSERT INTO police_announcements (job_name, title, content, author_identifier, author_name, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
    ]], { MiscB.JobName(xPlayer) or "", title, content, xPlayer.identifier, MiscB.CharName(xPlayer) })

    return { success = id ~= nil, id = id }
end)

CbLogged("police:removeAnnouncement", "Annonce supprimée", function(source, data)
    local xPlayer = officer(source)
    if not xPlayer then return { success = false } end

    local id = type(data) == "table" and MiscB.ToInt(data.id, 1) or MiscB.ToInt(data, 1)
    if not id then return { success = false } end

    MiscB.Update("DELETE FROM police_announcements WHERE id = ? AND job_name = ?", { id, MiscB.JobName(xPlayer) })
    return { success = true }
end)

CbLogged("police:addWantedNotice", "Avis de recherche émis", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end

    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false } end

    local citizen = MiscB.Single("SELECT firstname, lastname FROM characters WHERE identifier = ? LIMIT 1", { identifier })
    local id = MiscB.Insert([[
        INSERT INTO police_wanted_notices (citizen_identifier, citizen_name, reason, author_identifier, author_name, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
    ]], {
        identifier,
        citizen and ("%s %s"):format(citizen.firstname or "", citizen.lastname or "") or "",
        MiscB.Str(data.reason, 500) or "",
        xPlayer.identifier, MiscB.CharName(xPlayer),
    })

    return { success = id ~= nil, id = id }
end)

CbLogged("police:removeWantedNotice", "Avis de recherche levé", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end

    local id = type(data) == "table" and MiscB.ToInt(data.id, 1) or MiscB.ToInt(data, 1)
    if not id then return { success = false } end

    MiscB.Update("DELETE FROM police_wanted_notices WHERE id = ?", { id })
    return { success = true }
end)

CbLogged("police:addWantedVehicle", "Véhicule recherché ajouté", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local plate = MiscB.Str(data.plate, 12)
    if not plate then return { success = false } end

    local id = MiscB.Insert([[
        INSERT INTO police_wanted_vehicles (plate, reason, author_identifier, author_name, created_at)
        VALUES (?, ?, ?, ?, NOW())
    ]], { plate, MiscB.Str(data.reason, 500) or "", xPlayer.identifier, MiscB.CharName(xPlayer) })

    return { success = id ~= nil, id = id }
end)

CbLogged("police:removeWantedVehicle", "Véhicule recherché retiré", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end

    local id = type(data) == "table" and MiscB.ToInt(data.id, 1) or MiscB.ToInt(data, 1)
    if not id then return { success = false } end

    MiscB.Update("DELETE FROM police_wanted_vehicles WHERE id = ?", { id })
    return { success = true }
end)

local warrantColsReady = false
local function ensureWarrantColumns()
    if warrantColsReady then return end
    pcall(function()
        MiscB.Query("ALTER TABLE police_warrants ADD COLUMN `location` VARCHAR(190) NULL", {})
    end)
    pcall(function()
        MiscB.Query("ALTER TABLE police_warrants ADD COLUMN `description` TEXT NULL", {})
    end)
    pcall(function()
        MiscB.Query("ALTER TABLE police_warrants ADD COLUMN `warrant_type` VARCHAR(32) NULL DEFAULT 'search'", {})
    end)
    warrantColsReady = true
end

local function enrichWarrantRow(row)
    if not row then return row end
    local st = tostring(row.status or "open"):lower()
    if st ~= "closed" and st ~= "executed" and st ~= "cancelled" then st = "open" end
    row.status = st
    row.status_label = st == "closed" and "Clôturé"
        or (st == "executed" and "Exécuté"
        or (st == "cancelled" and "Annulé" or "Ouvert"))
    local wt = tostring(row.warrant_type or "search"):lower()
    if wt ~= "arrest" and wt ~= "search" and wt ~= "appearance" then wt = "search" end
    row.warrant_type = wt
    row.warrant_type_label = wt == "arrest" and "Arrestation"
        or (wt == "appearance" and "Comparution" or "Recherche")
    row.location = row.location or ""
    row.description = row.description or ""
    return row
end

local function buildWarrantSummary(rows)
    local summary = { total = 0, open = 0, closed = 0, executed = 0, cancelled = 0 }
    for i = 1, #rows do
        local r = rows[i]
        summary.total = summary.total + 1
        if r.status == "closed" then summary.closed = summary.closed + 1
        elseif r.status == "executed" then summary.executed = summary.executed + 1
        elseif r.status == "cancelled" then summary.cancelled = summary.cancelled + 1
        else summary.open = summary.open + 1 end
    end
    return summary
end

MiscB.Cb("police:getWarrants", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end
    ensureWarrantColumns()

    local identifier = citizenIdentifier(data)
    local rows
    if identifier then
        rows = MiscB.Query([[
            SELECT * FROM police_warrants WHERE citizen_identifier = ? ORDER BY id DESC LIMIT 100
        ]], { identifier })
    else
        rows = MiscB.Query("SELECT * FROM police_warrants ORDER BY id DESC LIMIT 200", {})
    end
    for i = 1, #rows do enrichWarrantRow(rows[i]) end
    return rows
end)

MiscB.Cb("police:getAllWarrants", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end
    ensureWarrantColumns()
    local rows = MiscB.Query("SELECT * FROM police_warrants ORDER BY id DESC LIMIT 300", {})
    for i = 1, #rows do enrichWarrantRow(rows[i]) end
    return rows
end)

MiscB.Cb("police:getWarrantBoard", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false, warrants = {}, summary = {} } end
    ensureWarrantColumns()
    local identifier = citizenIdentifier(data)
    local rows
    if identifier then
        rows = MiscB.Query([[
            SELECT * FROM police_warrants WHERE citizen_identifier = ? ORDER BY id DESC LIMIT 200
        ]], { identifier })
    else
        rows = MiscB.Query("SELECT * FROM police_warrants ORDER BY id DESC LIMIT 300", {})
    end
    for i = 1, #rows do enrichWarrantRow(rows[i]) end
    table.sort(rows, function(a, b)
        return tostring(a.citizen_name or ""):lower() < tostring(b.citizen_name or ""):lower()
    end)
    return {
        success = true,
        warrants = rows,
        summary = buildWarrantSummary(rows),
        canManage = hasMdtPerm(xPlayer, "manage_records") or MiscB.IsBoss(xPlayer),
    }
end)

CbLogged("police:createWarrant", "Mandat créé", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    ensureWarrantColumns()

    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false } end

    local citizen = MiscB.Single("SELECT firstname, lastname FROM characters WHERE identifier = ? LIMIT 1", { identifier })
    local reason = MiscB.Str(data.reason or data.title, 1000) or ""
    local location = MiscB.Str(data.location, 190) or ""
    local description = MiscB.Str(data.description or data.content, 4000) or ""
    local warrantType = tostring(data.warrant_type or data.type or "search"):lower()
    if warrantType ~= "arrest" and warrantType ~= "search" and warrantType ~= "appearance" then
        warrantType = "search"
    end

    local citizenName = citizen and ("%s %s"):format(citizen.firstname or "", citizen.lastname or "") or ""
    local id = MiscB.Insert([[
        INSERT INTO police_warrants (citizen_identifier, citizen_name, reason, status,
            author_identifier, author_name, job_name, location, description, warrant_type, created_at)
        VALUES (?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, NOW())
    ]], {
        identifier, citizenName, reason,
        xPlayer.identifier, MiscB.CharName(xPlayer), MiscB.JobName(xPlayer) or "",
        location, description, warrantType,
    })
    if not id then
        id = MiscB.Insert([[
            INSERT INTO police_warrants (citizen_identifier, citizen_name, reason, status,
                author_identifier, author_name, job_name, created_at)
            VALUES (?, ?, ?, 'open', ?, ?, ?, NOW())
        ]], {
            identifier, citizenName, reason,
            xPlayer.identifier, MiscB.CharName(xPlayer), MiscB.JobName(xPlayer) or "",
        })
    end

    return { success = id ~= nil, id = id }
end)

CbLogged("police:updateWarrantStatus", "Mandat mis à jour", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end

    local id = MiscB.ToInt(data.id or data.warrantId, 1)
    local status = MiscB.Str(data.status, 24)
    if not id or not status then return { success = false } end
    if status ~= "open" and status ~= "closed" and status ~= "executed" and status ~= "cancelled" then
        return { success = false }
    end

    MiscB.Update("UPDATE police_warrants SET status = ?, updated_at = NOW() WHERE id = ?", { status, id })
    return { success = true }
end)

CbLogged("police:editWarrant", "Mandat modifié", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end
    if type(data) ~= "table" then return { success = false } end
    ensureWarrantColumns()
    local id = MiscB.ToInt(data.id or data.warrantId, 1)
    if not id then return { success = false } end
    local row = MiscB.Single("SELECT id, author_identifier FROM police_warrants WHERE id = ? LIMIT 1", { id })
    if not row then return { success = false } end
    if row.author_identifier ~= xPlayer.identifier and not MiscB.IsBoss(xPlayer) and not hasMdtPerm(xPlayer, "manage_records") then
        return { success = false, message = "Permission insuffisante." }
    end
    local warrantType = tostring(data.warrant_type or data.type or "search"):lower()
    if warrantType ~= "arrest" and warrantType ~= "search" and warrantType ~= "appearance" then
        warrantType = "search"
    end
    MiscB.Update([[
        UPDATE police_warrants SET reason = ?, location = ?, description = ?, warrant_type = ?, updated_at = NOW()
        WHERE id = ?
    ]], {
        MiscB.Str(data.reason or data.title, 1000) or "",
        MiscB.Str(data.location, 190) or "",
        MiscB.Str(data.description or data.content, 4000) or "",
        warrantType,
        id,
    })
    return { success = true }
end)

local function canEditCodePenal(xPlayer)
    if not xPlayer then return false end
    return MiscB.IsBoss(xPlayer)
        or hasMdtPerm(xPlayer, "edit_code_penal")
        or hasMdtPerm(xPlayer, "manage_fines")
end

MiscB.Cb("police:getCodePenal", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false, items = {}, categories = {}, canEdit = false } end
    local items = {}
    if PoliceFineTypes and PoliceFineTypes.List then
        items = PoliceFineTypes.List()
    elseif type(Config) == "table" and type(Config.FineTypes) == "table" then
        items = Config.FineTypes
    end
    local categories = {
        { id = "contravention", label = "Contravention" },
        { id = "minor", label = "Délit mineur" },
        { id = "major", label = "Délit majeur" },
        { id = "crime", label = "Crime" },
    }
    if PoliceFineTypes and PoliceFineTypes.Categories then
        categories = PoliceFineTypes.Categories()
    end
    table.sort(items, function(a, b)
        local ca = tostring(a.category or "")
        local cb = tostring(b.category or "")
        if ca == cb then
            return tostring(a.label or ""):lower() < tostring(b.label or ""):lower()
        end
        return ca < cb
    end)
    return {
        success = true,
        items = items,
        categories = categories,
        canEdit = canEditCodePenal(xPlayer),
    }
end)

CbLogged("police:addCodePenal", "Infraction ajoutée au code pénal", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer or not canEditCodePenal(xPlayer) then
        return { success = false, message = "Permission insuffisante (Éditer le code pénal)." }
    end
    if not PoliceFineTypes or not PoliceFineTypes.Add then
        return { success = false, message = "Module code pénal indisponible." }
    end
    return PoliceFineTypes.Add(data)
end)

CbLogged("police:updateCodePenal", "Infraction code pénal modifiée", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer or not canEditCodePenal(xPlayer) then
        return { success = false, message = "Permission insuffisante (Éditer le code pénal)." }
    end
    if not PoliceFineTypes or not PoliceFineTypes.Update then
        return { success = false, message = "Module code pénal indisponible." }
    end
    return PoliceFineTypes.Update(data)
end)

CbLogged("police:deleteCodePenal", "Infraction code pénal supprimée", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer or not canEditCodePenal(xPlayer) then
        return { success = false, message = "Permission insuffisante (Éditer le code pénal)." }
    end
    if not PoliceFineTypes or not PoliceFineTypes.Delete then
        return { success = false, message = "Module code pénal indisponible." }
    end
    return PoliceFineTypes.Delete(data)
end)

MiscB.Cb("police:getFineTypes", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end
    if PoliceFineTypes and PoliceFineTypes.List then
        return PoliceFineTypes.List()
    end
    if type(Config) == "table" and type(Config.FineTypes) == "table" then
        return Config.FineTypes
    end
    return {}
end)

local function fineById(fineId)
    if PoliceFineTypes and PoliceFineTypes.Get then
        return PoliceFineTypes.Get(fineId)
    end
    if type(Config) ~= "table" or type(Config.FineTypes) ~= "table" then return nil end
    for i = 1, #Config.FineTypes do
        if tonumber(Config.FineTypes[i].id) == tonumber(fineId) then return Config.FineTypes[i] end
    end
    return nil
end

local function createFine(xPlayer, targetIdentifier, fine, amountOverride)
    local amount = MiscB.ToInt(amountOverride, 1, 10000000) or tonumber(fine and fine.amount) or 0
    if amount <= 0 then return nil end

    return MiscB.Insert([[
        INSERT INTO police_fines (target_identifier, officer_identifier, officer_name, job_name,
            fine_id, offense, category, amount, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())
    ]], {
        targetIdentifier, xPlayer.identifier, MiscB.CharName(xPlayer), MiscB.JobName(xPlayer) or "",
        fine and fine.id or 0,
        fine and fine.label or "Amende",
        fine and fine.category or "",
        amount,
    })
end

CbLogged("police:createFine", "Amende émise", function(source, data)
    local xPlayer = officer(source)
    if not xPlayer then return { success = false } end

    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false } end

    local fine = fineById(type(data) == "table" and data.fineId or nil)
    local id = createFine(xPlayer, identifier, fine, type(data) == "table" and data.amount or nil)
    if not id then return { success = false } end

    local xTarget = VFW.GetPlayerFromIdentifier(identifier)
    if xTarget then
        VFW.ShowNotification(xTarget.source, { type = "ROUGE", content = "Vous avez recu une amende." })
    end

    return { success = true, id = id }
end)

RegisterNetEvent("police:createFineFromMenu", function(targetServerId, fineId)
    local source = source
    local target = tonumber(targetServerId)
    local id = tonumber(fineId)
    if not target or not id then return end
    if not MiscB.Rate(source, "fine", 1200) then return end

    local xPlayer = officer(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end

    local fine = fineById(id)
    if not fine then return end

    if not createFine(xPlayer, xTarget.identifier, fine, nil) then return end

    VFW.ShowNotification(source, { type = "VERT", content = ("Amende de %d$ emise."):format(fine.amount) })
    VFW.ShowNotification(target, { type = "ROUGE", content = ("Amende recue : %s (%d$)"):format(fine.label, fine.amount) })
end)

MiscB.Cb("police:getCitizenFines", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local identifier = citizenIdentifier(data)
    if not identifier then return {} end

    return MiscB.Query([[
        SELECT id, offense, category, amount, status, officer_name, created_at
        FROM police_fines WHERE target_identifier = ? ORDER BY id DESC LIMIT 200
    ]], { identifier })
end)

CbLogged("police:cancelFine", "Amende annulée", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return { success = false } end

    local id = type(data) == "table" and MiscB.ToInt(data.id or data.fineId, 1) or MiscB.ToInt(data, 1)
    if not id then return { success = false } end

    MiscB.Update("UPDATE police_fines SET status = 'cancelled', cancelled_at = NOW() WHERE id = ?", { id })
    return { success = true }
end)

CbLogged("police:togglePPA", "PPA modifié", function(source, data)
    local xPlayer = officer(source)
    if not xPlayer then return { success = false } end

    local identifier = citizenIdentifier(data)
    if not identifier then return { success = false } end

    local existing = MiscB.Single("SELECT identifier FROM police_ppa WHERE identifier = ? LIMIT 1", { identifier })
    local granted
    if existing then
        MiscB.Update("DELETE FROM police_ppa WHERE identifier = ?", { identifier })
        granted = false
    else
        MiscB.Update([[
            INSERT INTO police_ppa (identifier, label, granted_by, granted_at) VALUES (?, 'PPA', ?, NOW())
        ]], { identifier, xPlayer.identifier })
        granted = true
    end

    TriggerClientEvent("mdtApple:update", -1, { type = "citizen", identifier = identifier })
    return { success = true, granted = granted }
end)

MiscB.Cb("police:searchItems", function(source, data)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local term = type(data) == "table" and MiscB.Str(data.search or data.query or data.name, 64) or MiscB.Str(data, 64)
    if not term or term == "" then return {} end

    local out = {}
    local lowered = term:lower()
    if type(VFW.Items) == "table" then
        for name, def in pairs(VFW.Items) do
            local label = (type(def) == "table" and def.label) or name
            if name:lower():find(lowered, 1, true) or tostring(label):lower():find(lowered, 1, true) then
                out[#out + 1] = { name = name, label = label }
                if #out >= 100 then break end
            end
        end
    end
    return out
end)

MiscB.Cb("police:getImpoundedVehicles", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    return MiscB.Query([[
        SELECT v.plate, v.vehName AS model, c.firstname, c.lastname
        FROM owned_vehicles v LEFT JOIN characters c ON c.identifier = v.owner
        WHERE v.pounded = 1 ORDER BY v.plate ASC LIMIT 200
    ]], {})
end)

local cameras = nil

-- Le modele de la camera n'existait que cote client : la colonne manquait, et le prop
-- choisi dans le builder etait perdu des le rechargement. On l'ajoute si besoin.
local function ensureCameraModelColumn()
    local exists = MiscB.Query([[
        SELECT COLUMN_NAME FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'police_cameras' AND COLUMN_NAME = 'prop_model'
    ]], {})

    if type(exists) == "table" and #exists > 0 then return end

    MiscB.Query("ALTER TABLE police_cameras ADD COLUMN `prop_model` VARCHAR(64) DEFAULT NULL", {})
end

CreateThread(ensureCameraModelColumn)

--- Qui peut poser, deplacer ou retirer une camera.
---
--- L'ancienne regle exigeait d'etre policier ET patron. Le menu staff « Cameras police »
--- est pourtant garde par sa propre permission : un administrateur qui n'est pas en service
--- police voyait la camera se poser a l'ecran puis disparaitre, sans message.
local function cameraBuilder(source)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end

    if xPlayer.hasPermission("builder_cameras")
        or xPlayer.hasPermission("dev")
        or xPlayer.hasPermission("admin") then
        return xPlayer
    end

    if MiscB.IsLawEnforcement(xPlayer) and MiscB.IsBoss(xPlayer) then return xPlayer end
    return nil
end

local function loadCameras()
    if cameras then return cameras end
    cameras = MiscB.Query("SELECT id, label, x, y, z, rx, ry, rz, job_name, prop_model FROM police_cameras", {})
    return cameras
end

MiscB.Cb("police:getAllCameras", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end
    return loadCameras()
end)

MiscB.Cb("police:getCameraCount", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return 0 end
    return #loadCameras()
end)

MiscB.Cb("police:placeCamera", function(source, data)
    local xPlayer = cameraBuilder(source)
    if not xPlayer then return { success = false, error = "Permission refusee." } end
    if type(data) ~= "table" then return { success = false } end

    -- Jamais nil : un nil en fin de tableau de parametres tronque la liste et la requete
    -- part avec un argument de moins.
    local propModel = MiscB.Str(data.prop_model or data.model, 64) or "prop_cctv_cam_01a"

    -- Le client envoie le nom sous `name` ; `label` n'arrivait jamais et toutes les
    -- cameras s'appelaient « Camera ».
    local label = MiscB.Str(data.label or data.name, 96) or "Camera"

    local id = MiscB.Insert([[
        INSERT INTO police_cameras (label, x, y, z, rx, ry, rz, job_name, prop_model)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ]], {
        label,
        MiscB.ToNum(data.x, 0.0), MiscB.ToNum(data.y, 0.0), MiscB.ToNum(data.z, 0.0),
        MiscB.ToNum(data.rx, 0.0), MiscB.ToNum(data.ry, 0.0), MiscB.ToNum(data.rz, 0.0),
        MiscB.JobName(xPlayer) or "",
        propModel,
    })
    if not id then return { success = false, error = "Enregistrement refuse par la base." } end

    cameras = nil
    TriggerClientEvent("police:cameras:spawn", -1, {
        id = id,
        label = label,
        x = MiscB.ToNum(data.x, 0.0), y = MiscB.ToNum(data.y, 0.0), z = MiscB.ToNum(data.z, 0.0),
        rx = MiscB.ToNum(data.rx, 0.0), ry = MiscB.ToNum(data.ry, 0.0), rz = MiscB.ToNum(data.rz, 0.0),
        prop_model = propModel,
    })
    return { success = true, id = id }
end)

-- Le builder proposait six modeles de camera et appelait ce point d'entree pour
-- enregistrer le choix. Il n'avait jamais ete ecrit : le menu attendait la reponse puis
-- affichait « Erreur », et la camera reprenait son prop d'origine au rechargement.
MiscB.Cb("police:updateCameraModel", function(source, data)
    local xPlayer = cameraBuilder(source)
    if not xPlayer then return { success = false, message = "Permission refusee." } end
    if type(data) ~= "table" then return { success = false, message = "Donnees invalides." } end

    local id = MiscB.ToInt(data.id, 1)
    local propModel = MiscB.Str(data.prop_model, 64)
    if not id or not propModel then return { success = false, message = "Donnees invalides." } end

    MiscB.Update("UPDATE police_cameras SET prop_model = ? WHERE id = ?", { propModel, id })
    cameras = nil

    -- Aucun handler client pour un « modele change » : on retire puis on repose, avec les
    -- deux evenements qui existent deja, pour que tous les joueurs voient le nouveau prop.
    local row = MiscB.Query(
        "SELECT id, label, x, y, z, rx, ry, rz, prop_model FROM police_cameras WHERE id = ?", { id })[1]
    if row then
        TriggerClientEvent("police:cameras:remove", -1, id)
        TriggerClientEvent("police:cameras:spawn", -1, row)
    end

    return { success = true }
end)

MiscB.Cb("police:deleteCamera", function(source, data)
    local xPlayer = cameraBuilder(source)
    if not xPlayer then return { success = false, error = "Permission refusee." } end

    local id = type(data) == "table" and MiscB.ToInt(data.id or data.cameraId, 1) or MiscB.ToInt(data, 1)
    if not id then return { success = false } end

    MiscB.Update("DELETE FROM police_cameras WHERE id = ?", { id })
    cameras = nil
    TriggerClientEvent("police:cameras:remove", -1, id)
    return { success = true }
end)

MiscB.Cb("police:bodycam:getRecording", function(source, recordingId)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return nil end

    local id = MiscB.ToInt(recordingId, 1)
    if not id then return nil end

    local row = MiscB.Single("SELECT * FROM police_bodycam_recordings WHERE id = ? LIMIT 1", { id })
    if not row then return nil end
    row.data = VFW.DB.Decode(row.data, {})
    return row
end)

MiscB.Cb("police:fingerprintScanner:scan", function(source, targetServerId)
    local xPlayer = officer(source)
    if not xPlayer then return nil end

    local target = tonumber(targetServerId)
    if not target then return nil end

    local xTarget = VFW.GetPlayerFromId(target)
    if not xTarget then return nil end

    MiscB.Insert([[
        INSERT INTO police_fingerprint_scans (officer_identifier, officer_name, citizen_identifier, citizen_name, created_at)
        VALUES (?, ?, ?, ?, NOW())
    ]], { xPlayer.identifier, MiscB.CharName(xPlayer), xTarget.identifier, MiscB.CharName(xTarget) })

    return {
        success = true,
        identifier = xTarget.identifier,
        firstName = xTarget.firstName,
        lastName = xTarget.lastName,
        name = MiscB.CharName(xTarget),
        dateofbirth = xTarget.dateofbirth,
        sex = xTarget.sex,
        mugshot = xTarget.mugshot,
    }
end)

MiscB.Cb("police:fingerprintScanner:getHistory", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return {} end

    return MiscB.Query([[
        SELECT id, officer_name, citizen_identifier, citizen_name, created_at
        FROM police_fingerprint_scans ORDER BY id DESC LIMIT 100
    ]], {})
end)

local prisoners = {}
local ethyloRequests = {}

-- Le registre des détenus n'était jamais rempli : la liste du staff et le
-- panneau police restaient vides même avec des joueurs en cellule. Il se
-- remplit maintenant depuis le circuit d'incarcération (34_17_prison.lua), qui
-- reste seul maître de la peine.
AddEventHandler("vfw:prison:register", function(identifier, data)
    if type(identifier) ~= "string" or type(data) ~= "table" then return end
    prisoners[identifier] = {
        name = data.name or "Inconnu",
        minutes = tonumber(data.minutes) or 0,
        reason = data.reason or "",
        startedAt = tonumber(data.startedAt) or os.time(),
        escaped = false,
    }
end)

AddEventHandler("vfw:prison:unregister", function(identifier)
    if type(identifier) ~= "string" then return end
    prisoners[identifier] = nil
end)

MiscB.Cb("police:getPrisoners", function(source)
    local xPlayer = officerOrJustice(source)
    if not xPlayer then return {} end

    local out = {}
    for identifier, data in pairs(prisoners) do
        local xTarget = VFW.GetPlayerFromIdentifier(identifier)
        out[#out + 1] = {
            identifier = identifier,
            serverId = xTarget and xTarget.source or nil,
            name = xTarget and MiscB.CharName(xTarget) or data.name,
            minutes = data.minutes,
            remaining = math.max(0, data.minutes - math.floor((os.time() - data.startedAt) / 60)),
            escaped = data.escaped == true,
            online = xTarget ~= nil,
        }
    end
    return out
end)

RegisterNetEvent("police:releasePrisoner", function(targetId)
    local source = source
    local target = tonumber(targetId)
    if not target then return end

    local xPlayer = officerOrJustice(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end

    -- Passer par le circuit prison : il ramène aussi le joueur au point de
    -- sortie. Avant, il était libéré sur place, donc à l'intérieur des murs.
    if VFW.Prison and VFW.Prison.Release then
        VFW.Prison.Release(xTarget, false)
    else
        prisoners[xTarget.identifier] = nil
        xTarget.setMeta("jail", 0)
        TriggerClientEvent("police:prison:release", target)
    end
end)

RegisterNetEvent("police:reduceSentence", function(targetId, minutes)
    local source = source
    local target = tonumber(targetId)
    local amount = MiscB.ToInt(minutes, 1, 100000)
    if not target or not amount then return end

    local xPlayer = officerOrJustice(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end

    local data = prisoners[xTarget.identifier]
    if not data then return end

    data.minutes = math.max(0, data.minutes - amount)
    xTarget.setMeta("jail", data.minutes)

    if data.minutes <= 0 then
        if VFW.Prison and VFW.Prison.Release then
            VFW.Prison.Release(xTarget, false)
        else
            prisoners[xTarget.identifier] = nil
            TriggerClientEvent("police:prison:release", target)
        end
        return
    end

    TriggerClientEvent("police:prison:updateTimer", target, data.minutes)
end)

RegisterNetEvent("police:prison:saveSkin", function(skin)
    local source = source
    if type(skin) ~= "table" then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    MiscB.Update([[
        INSERT INTO police_prison_skins (identifier, skin, created_at) VALUES (?, ?, NOW())
        ON DUPLICATE KEY UPDATE skin = VALUES(skin), created_at = NOW()
    ]], { xPlayer.identifier, VFW.DB.Encode(skin) })
end)

RegisterNetEvent("police:prison:escaped", function()
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local data = prisoners[xPlayer.identifier]
    if data then data.escaped = true end

    local officers = MiscB.PlayersWithJobs(GetPoliceJobsArray and GetPoliceJobsArray() or { "police" })
    for i = 1, #officers do
        VFW.ShowNotification(officers[i].source, {
            type = "ROUGE",
            content = ("Evasion signalee : %s"):format(MiscB.CharName(xPlayer)),
        })
    end

    TriggerClientEvent("police:prison:resetEscape", source)
end)

RegisterNetEvent("police:prison:clothesClaimed", function()
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local row = MiscB.Single("SELECT skin FROM police_prison_skins WHERE identifier = ? LIMIT 1", { xPlayer.identifier })
    if not row then return end

    MiscB.Update("DELETE FROM police_prison_skins WHERE identifier = ?", { xPlayer.identifier })
    TriggerClientEvent("vfw:skin:apply", source, VFW.DB.Decode(row.skin, {}))
end)

RegisterNetEvent("police:gunpowder:playerFired", function()
    local source = source
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end
    xPlayer.setMeta("gunpowder", os.time())
end)

RegisterNetEvent("police:gunpowder:test", function(targetServerId)
    local source = source
    local target = tonumber(targetServerId)
    if not target then return end
    if not MiscB.Rate(source, "gunpowder", 2000) then return end

    local xPlayer = officer(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end

    if not xPlayer.haveItem("gsr_kit", 1) then
        VFW.ShowNotification(source, { type = "ROUGE", content = "Vous n'avez pas de kit de test." })
        return
    end
    xPlayer.removeInventoryItem("gsr_kit", 1)

    local last = tonumber(xTarget.getMeta and xTarget.getMeta("gunpowder")) or 0
    local positive = last > 0 and (os.time() - last) < 1800

    TriggerClientEvent("police:gunpowder:result", source, positive, target)
    VFW.ShowNotification(source, {
        type = positive and "ROUGE" or "VERT",
        content = positive and "Test positif : traces de poudre." or "Test negatif.",
    })
end)

RegisterNetEvent("police:ethylotest:startTest", function(serverId)
    local source = source
    local target = tonumber(serverId)
    if not target then return end
    if not MiscB.Rate(source, "ethylo", 2000) then return end

    local xPlayer = officer(source)
    local xTarget = VFW.GetPlayerFromId(target)
    if not xPlayer or not xTarget then return end

    TriggerClientEvent("police:ethylotest:showPopup", target, MiscB.CharName(xPlayer))
    ethyloRequests[target] = source
end)

RegisterNetEvent("police:ethylotest:respond", function(isPositive, rate)
    local source = source
    local agent = ethyloRequests[source]
    ethyloRequests[source] = nil
    if not agent or not VFW.GetPlayerFromId(agent) then return end

    TriggerClientEvent("police:ethylotest:showDevice", agent, isPositive == true, MiscB.ToNum(rate, 0.0))
end)

local alerts = {}
local alertSeq = 0
local units = {}
local unitSeq = 0
local playerUnits = {}

local function alertPayload(alert)
    return {
        id = alert.id,
        title = alert.title,
        message = alert.message,
        code = alert.code,
        job = alert.job,
        x = alert.x, y = alert.y, z = alert.z,
        district = alert.district,
        time = alert.time,
        status = alert.status,
        assigned = alert.assigned,
        author = alert.author,
    }
end

local function broadcastAlert(alert, event)
    local receivers = MiscB.PlayersWithJobs(alert.job)
    for i = 1, #receivers do
        if MiscB.OnDuty(receivers[i]) then
            TriggerClientEvent(event, receivers[i].source, alertPayload(alert))
        end
    end
end

local function createAlert(source, data, jobOverride)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return nil end

    alertSeq = alertSeq + 1
    local alert = {
        id = alertSeq,
        title = MiscB.Str(data.title, 190) or "Alerte",
        message = MiscB.Str(data.message or data.description, 1000) or "",
        code = MiscB.Str(data.code, 32),
        job = jobOverride or MiscB.Str(data.job, 64) or MiscB.JobName(xPlayer) or "police",
        x = MiscB.ToNum(data.x, 0.0),
        y = MiscB.ToNum(data.y, 0.0),
        z = MiscB.ToNum(data.z, 0.0),
        district = MiscB.Str(data.district, 96),
        time = os.time(),
        status = "open",
        assigned = {},
        author = MiscB.CharName(xPlayer),
    }
    alerts[alert.id] = alert

    MiscB.Insert([[
        INSERT INTO police_dispatch_alerts (job_name, title, message, code, x, y, z, district, author_name, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
    ]], { alert.job, alert.title, alert.message, alert.code, alert.x, alert.y, alert.z, alert.district, alert.author })

    broadcastAlert(alert, "police:dispatch:incoming")
    return alert
end

RegisterNetEvent("police:dispatch:create", function(data)
    local source = source
    if type(data) ~= "table" then return end
    if not MiscB.Rate(source, "dispatchcreate", 1000) then return end
    createAlert(source, data, nil)
end)

RegisterNetEvent("usss:dispatch:create", function(data)
    local source = source
    if type(data) ~= "table" then return end
    if not MiscB.Rate(source, "dispatchcreate", 1000) then return end
    createAlert(source, data, "usss")
end)

RegisterNetEvent("dispatch:server:requestBackup", function(level)
    local source = source
    local lvl = MiscB.ToInt(level, 0, 10) or 1
    if not MiscB.Rate(source, "backup", 5000) then return end

    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    local coords = xPlayer.getCoords()
    createAlert(source, {
        title = ("DEMANDE DE RENFORT NIVEAU %d"):format(lvl),
        message = ("%s demande des renforts."):format(MiscB.CharName(xPlayer)),
        code = "BACKUP",
        x = coords.x, y = coords.y, z = coords.z,
    }, nil)
end)

RegisterNetEvent("police:dispatch:accept", function(alertId)
    local source = source
    local id = MiscB.ToInt(alertId, 1)
    if not id then return end

    local xPlayer = officer(source)
    local alert = id and alerts[id] or nil
    if not xPlayer or not alert then return end

    alert.assigned[tostring(source)] = MiscB.CharName(xPlayer)
    alert.status = "assigned"
    broadcastAlert(alert, "police:dispatch:alertUpdated")
end)

RegisterNetEvent("police:dispatch:assignAll", function(alertId)
    local source = source
    local id = MiscB.ToInt(alertId, 1)
    if not id then return end

    local xPlayer = officer(source)
    local alert = id and alerts[id] or nil
    if not xPlayer or not alert then return end

    local receivers = MiscB.PlayersWithJobs(alert.job)
    for i = 1, #receivers do
        if MiscB.OnDuty(receivers[i]) then
            alert.assigned[tostring(receivers[i].source)] = MiscB.CharName(receivers[i])
        end
    end
    alert.status = "assigned"
    broadcastAlert(alert, "police:dispatch:alertUpdated")
end)

RegisterNetEvent("police:dispatch:resend", function(alertId)
    local source = source
    local id = MiscB.ToInt(alertId, 1)
    if not id then return end

    local xPlayer = officer(source)
    local alert = id and alerts[id] or nil
    if not xPlayer or not alert then return end

    broadcastAlert(alert, "police:dispatch:incoming")
end)

RegisterNetEvent("police:dispatch:close", function(alertId)
    local source = source
    local id = MiscB.ToInt(alertId, 1)
    if not id then return end

    local xPlayer = officer(source)
    local alert = id and alerts[id] or nil
    if not xPlayer or not alert then return end

    alert.status = "closed"
    broadcastAlert(alert, "police:dispatch:alertUpdated")
    alerts[id] = nil
end)

MiscB.Cb("police:dispatch:getActiveAlerts", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return {} end

    local job = MiscB.JobName(xPlayer)
    local out = {}
    for _, alert in pairs(alerts) do
        if alert.job == job then out[#out + 1] = alertPayload(alert) end
    end
    table.sort(out, function(a, b) return (a.time or 0) > (b.time or 0) end)
    return out
end)

MiscB.Cb("police:dispatch:getHistory", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return {} end

    return MiscB.Query([[
        SELECT id, title, message, code, x, y, z, district, author_name, created_at
        FROM police_dispatch_alerts WHERE job_name = ? ORDER BY id DESC LIMIT 100
    ]], { MiscB.JobName(xPlayer) })
end)

local function memberInfo(src)
    local xp = VFW.GetPlayerFromId(tonumber(src))
    if not xp then return { serverId = tonumber(src), name = "Inconnu" } end
    local mat = MiscB.Single("SELECT matricule FROM police_matricules WHERE identifier = ? LIMIT 1", { xp.identifier })
    return {
        serverId = xp.source,
        identifier = xp.identifier,
        name = MiscB.CharName(xp),
        grade = xp.job and xp.job.grade or 0,
        grade_label = xp.job and (xp.job.grade_label or "") or "",
        matricule = mat and mat.matricule or nil,
    }
end

local function unitsPayload(xPlayer)
    local job = MiscB.JobName(xPlayer)
    local out = {}
    for id, unit in pairs(units) do
        if unit.job == job then
            local members = {}
            for src, _name in pairs(unit.members) do
                members[#members + 1] = memberInfo(src)
            end
            out[#out + 1] = {
                id = id,
                name = unit.name,
                status = unit.status or "disponible",
                vehicle = unit.vehicle or "",
                weapons = unit.weapons or "",
                members = members,
            }
        end
    end

    local row = MiscB.Single("SELECT matricule FROM police_matricules WHERE identifier = ? LIMIT 1", { xPlayer.identifier })

    return {
        matricule = row and row.matricule or nil,
        units = out,
        myUnitId = playerUnits[xPlayer.source],
        isBoss = MiscB.IsBoss(xPlayer) == true,
        canManagePatrols = hasMdtPerm(xPlayer, "manage_patrols"),
    }
end

local function broadcastUnits(job)
    local receivers = MiscB.PlayersWithJobs(job)
    for i = 1, #receivers do
        local payload = unitsPayload(receivers[i])
        TriggerClientEvent("police:units:updated", receivers[i].source, payload)
        TriggerClientEvent("usss:units:updated", receivers[i].source, payload)
        TriggerClientEvent("mdtApple:update", receivers[i].source, { type = "units", data = payload })
    end
end

local function notifyAssigned(targetSource, unitName)
    TriggerClientEvent("mdtApple:patrolAssigned", targetSource, {
        name = unitName or "Patrouille",
    })
    VFW.ShowNotification(targetSource, {
        type = "JAUNE",
        content = ("Affecte a la patrouille : %s"):format(unitName or "Patrouille"),
    })
end

MiscB.Cb("police:units:getData", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return { matricule = nil, units = {}, myUnitId = nil } end
    return unitsPayload(xPlayer)
end)

MiscB.Cb("usss:units:getData", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return { matricule = nil, units = {}, myUnitId = nil } end
    return unitsPayload(xPlayer)
end)

local function createUnit(source, data)
    local xPlayer = officer(source)
    if not xPlayer or type(data) ~= "table" then
        return { success = false, message = "Accès refusé." }
    end

    local name = MiscB.Str(data.name, 64)
    if name then
        name = name:gsub("^%s+", ""):gsub("%s+$", "")
        if name == "" then name = nil end
    end
    if not name then
        return { success = false, message = "Nom de patrouille invalide." }
    end

    unitSeq = unitSeq + 1
    local members = { [tostring(source)] = MiscB.CharName(xPlayer) }
    units[unitSeq] = {
        job = MiscB.JobName(xPlayer),
        name = name,
        status = MiscB.Str(data.status, 32) or "disponible",
        vehicle = MiscB.Str(data.vehicle, 64) or "",
        weapons = MiscB.Str(data.weapons, 190) or "",
        members = members,
    }
    playerUnits[source] = unitSeq

    if type(data.memberIds) == "table" then
        for i = 1, #data.memberIds do
            local sid = tonumber(data.memberIds[i])
            if sid and sid ~= source then
                local other = VFW.GetPlayerFromId(sid)
                if other and MiscB.JobName(other) == units[unitSeq].job then
                    if playerUnits[sid] and units[playerUnits[sid]] then
                        units[playerUnits[sid]].members[tostring(sid)] = nil
                    end
                    units[unitSeq].members[tostring(sid)] = MiscB.CharName(other)
                    playerUnits[sid] = unitSeq
                    notifyAssigned(sid, name)
                end
            end
        end
    end

    notifyAssigned(source, name)
    broadcastUnits(MiscB.JobName(xPlayer))
    return { success = true, unitId = unitSeq, data = unitsPayload(xPlayer) }
end

local function joinUnit(source, data)
    local xPlayer = officer(source)
    if not xPlayer or type(data) ~= "table" then return end

    local id = MiscB.ToInt(data.unitId, 1)
    local unit = id and units[id] or nil
    if not unit or unit.job ~= MiscB.JobName(xPlayer) then return end

    if playerUnits[source] and units[playerUnits[source]] then
        units[playerUnits[source]].members[tostring(source)] = nil
    end

    unit.members[tostring(source)] = MiscB.CharName(xPlayer)
    playerUnits[source] = id
    notifyAssigned(source, unit.name)
    broadcastUnits(unit.job)
end

local function leaveUnit(source)
    local id = playerUnits[source]
    if not id then return end

    local unit = units[id]
    playerUnits[source] = nil
    if not unit then return end

    unit.members[tostring(source)] = nil
    if next(unit.members) == nil then units[id] = nil end
    broadcastUnits(unit.job)
end

local function changeMatricule(source, data)
    local xPlayer = officer(source)
    if not xPlayer or type(data) ~= "table" then return { success = false } end

    local matricule = MiscB.Str(data.matricule, 16)
    if not matricule then return { success = false } end

    local targetIdent = MiscB.Str(data.targetIdentifier or data.identifier, 80)
    if targetIdent and targetIdent ~= xPlayer.identifier then
        if not MiscB.IsBoss(xPlayer) then
            return { success = false, message = "Seul un haut grade peut modifier un matricule." }
        end
    else
        targetIdent = xPlayer.identifier
    end

    local jobName = MiscB.JobName(xPlayer) or ""
    MiscB.Update([[
        INSERT INTO police_matricules (identifier, job_name, matricule) VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE matricule = VALUES(matricule), job_name = VALUES(job_name)
    ]], { targetIdent, jobName, matricule })

    broadcastUnits(jobName)
    TriggerClientEvent("mdtApple:update", -1, { type = "officers" })
    return { success = true }
end

local function updateUnitMeta(source, data)
    local xPlayer = officer(source)
    if not xPlayer or type(data) ~= "table" then return end
    local id = MiscB.ToInt(data.unitId, 1)
    local unit = id and units[id] or nil
    if not unit or unit.job ~= MiscB.JobName(xPlayer) then return end
    if data.status then unit.status = MiscB.Str(data.status, 32) or unit.status end
    if data.vehicle ~= nil then unit.vehicle = MiscB.Str(data.vehicle, 64) or "" end
    if data.weapons ~= nil then unit.weapons = MiscB.Str(data.weapons, 190) or "" end
    broadcastUnits(unit.job)
end

local function assignToUnit(source, data)
    local xPlayer = officer(source)
    if not xPlayer or type(data) ~= "table" then
        return { success = false, message = "Accès refusé." }
    end
    if not hasMdtPerm(xPlayer, "manage_patrols") then
        return { success = false, message = "Permission Tablette requise (gérer les patrouilles)." }
    end

    local id = MiscB.ToInt(data.unitId, 1)
    local targetId = MiscB.ToInt(data.serverId or data.targetId, 1)
    local unit = id and units[id] or nil
    if not unit or not targetId then
        return { success = false, message = "Patrouille introuvable." }
    end
    if unit.job ~= MiscB.JobName(xPlayer) then
        return { success = false, message = "Accès refusé." }
    end

    local other = VFW.GetPlayerFromId(targetId)
    if not other or MiscB.JobName(other) ~= unit.job then
        return { success = false, message = "Agent introuvable." }
    end

    if playerUnits[targetId] and units[playerUnits[targetId]] then
        local prev = units[playerUnits[targetId]]
        prev.members[tostring(targetId)] = nil
        if next(prev.members) == nil then
            units[playerUnits[targetId]] = nil
        end
    end

    unit.members[tostring(targetId)] = MiscB.CharName(other)
    playerUnits[targetId] = id
    notifyAssigned(targetId, unit.name)
    broadcastUnits(unit.job)
    return { success = true, data = unitsPayload(xPlayer) }
end

local function removeFromUnit(source, data)
    local xPlayer = officer(source)
    if not xPlayer or type(data) ~= "table" then
        return { success = false, message = "Accès refusé." }
    end
    if not hasMdtPerm(xPlayer, "manage_patrols") then
        return { success = false, message = "Permission Tablette requise (gérer les patrouilles)." }
    end

    local id = MiscB.ToInt(data.unitId, 1)
    local targetId = MiscB.ToInt(data.serverId or data.targetId, 1)
    local unit = id and units[id] or nil
    if not unit or not targetId then
        return { success = false, message = "Patrouille introuvable." }
    end
    if unit.job ~= MiscB.JobName(xPlayer) then
        return { success = false, message = "Accès refusé." }
    end
    if not unit.members[tostring(targetId)] then
        return { success = false, message = "Cet agent n'est pas dans la patrouille." }
    end

    unit.members[tostring(targetId)] = nil
    if playerUnits[targetId] == id then
        playerUnits[targetId] = nil
    end
    if next(unit.members) == nil then
        units[id] = nil
    end

    TriggerClientEvent("mdtApple:patrolAssigned", targetId, { name = nil, removed = true })
    VFW.ShowNotification(targetId, {
        type = "JAUNE",
        content = "Tu as été retiré de ta patrouille.",
    })
    broadcastUnits(unit.job)
    return { success = true, data = unitsPayload(xPlayer) }
end

RegisterNetEvent("police:units:createUnit", function(data)
    createUnit(source, data)
end)

MiscB.Cb("police:units:createUnit", function(source, data)
    return createUnit(source, data) or { success = false }
end)

RegisterNetEvent("police:units:joinUnit", function(data)
    joinUnit(source, data)
end)

RegisterNetEvent("police:units:leaveUnit", function()
    leaveUnit(source)
end)

RegisterNetEvent("police:units:changeMatricule", function(data)
    changeMatricule(source, data)
end)

RegisterNetEvent("police:units:updateMeta", function(data)
    updateUnitMeta(source, data)
end)

RegisterNetEvent("police:units:assign", function(data)
    assignToUnit(source, data)
end)

MiscB.Cb("police:units:assign", function(source, data)
    return assignToUnit(source, data) or { success = false }
end)

RegisterNetEvent("police:units:remove", function(data)
    removeFromUnit(source, data)
end)

MiscB.Cb("police:units:remove", function(source, data)
    return removeFromUnit(source, data) or { success = false }
end)

RegisterNetEvent("usss:units:createUnit", function(data)
    createUnit(source, data)
end)

RegisterNetEvent("usss:units:joinUnit", function(data)
    joinUnit(source, data)
end)

RegisterNetEvent("usss:units:leaveUnit", function()
    leaveUnit(source)
end)

RegisterNetEvent("usss:units:changeMatricule", function(data)
    changeMatricule(source, data)
end)

MiscB.Cb("police:units:changeMatricule", function(source, data)
    return changeMatricule(source, data)
end)


AddEventHandler("vfw:playerDropped", function(source)
    leaveUnit(source)
    ethyloRequests[source] = nil
end)


-- ══════════════════════════════════════════════════════════════════════════
-- MDT Apple: matricule auto, alertes carte, push live
-- ══════════════════════════════════════════════════════════════════════════

--- Plus petit entier libre (comble les trous : 5 et 7 → prochain = 6).
local function nextMatricule(jobName)
    local rows = MiscB.Query([[
        SELECT CAST(matricule AS UNSIGNED) AS n FROM police_matricules
        WHERE job_name = ? AND matricule REGEXP '^[0-9]+$'
        ORDER BY n ASC
    ]], { jobName }) or {}

    local used = {}
    for i = 1, #rows do
        local n = tonumber(rows[i].n)
        if n and n > 0 then used[n] = true end
    end

    local i = 1
    while used[i] do i = i + 1 end
    return tostring(i)
end

local function listMatriculeGaps(jobName)
    local rows = MiscB.Query([[
        SELECT CAST(matricule AS UNSIGNED) AS n FROM police_matricules
        WHERE job_name = ? AND matricule REGEXP '^[0-9]+$'
        ORDER BY n ASC
    ]], { jobName }) or {}

    local used = {}
    local maxN = 0
    for i = 1, #rows do
        local n = tonumber(rows[i].n)
        if n and n > 0 then
            used[n] = true
            if n > maxN then maxN = n end
        end
    end

    local gaps = {}
    for i = 1, maxN do
        if not used[i] then gaps[#gaps + 1] = tostring(i) end
    end
    return gaps, maxN
end

local function ensureMatricule(xPlayer)
    if not xPlayer or not MiscB.IsLawEnforcement(xPlayer) then return end
    local job = MiscB.JobName(xPlayer)
    if not job or job == "" or job == "unemployed" then return end
    local existing = MiscB.Single(
        "SELECT matricule FROM police_matricules WHERE identifier = ? LIMIT 1",
        { xPlayer.identifier }
    )
    if existing and existing.matricule and existing.matricule ~= "" then return existing.matricule end
    local mat = nextMatricule(job)
    MiscB.Update([[
        INSERT INTO police_matricules (identifier, job_name, matricule) VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE matricule = VALUES(matricule), job_name = VALUES(job_name)
    ]], { xPlayer.identifier, job, mat })
    return mat
end

--- Haut grade : renumérote 1..N (grade DESC puis nom) pour combler tous les trous.
MiscB.Cb("police:units:rebuildMatricules", function(source)
    local xPlayer = officer(source)
    if not xPlayer or not MiscB.IsBoss(xPlayer) then
        return { success = false, message = "Réservé aux hauts grades." }
    end

    local job = MiscB.JobName(xPlayer)
    if not job or job == "" then return { success = false } end

    local officers = MiscB.Query([[
        SELECT c.identifier, c.firstname, c.lastname, c.job_grade, m.matricule
        FROM characters c
        LEFT JOIN police_matricules m ON m.identifier = c.identifier
        WHERE c.job = ?
        ORDER BY c.job_grade DESC, c.lastname ASC, c.firstname ASC
    ]], { job }) or {}

    table.sort(officers, function(a, b)
        local ga = tonumber(a.job_grade) or 0
        local gb = tonumber(b.job_grade) or 0
        if ga ~= gb then return ga > gb end
        local na = tonumber(a.matricule)
        local nb = tonumber(b.matricule)
        if na and nb and na ~= nb then return na < nb end
        if na and not nb then return true end
        if nb and not na then return false end
        local nameA = ("%s %s"):format(a.lastname or "", a.firstname or "")
        local nameB = ("%s %s"):format(b.lastname or "", b.firstname or "")
        return nameA < nameB
    end)

    -- Pass 1: temporary unique values to avoid unique-key collisions
    for i = 1, #officers do
        MiscB.Update([[
            INSERT INTO police_matricules (identifier, job_name, matricule) VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE matricule = VALUES(matricule), job_name = VALUES(job_name)
        ]], { officers[i].identifier, job, ("tmp_%d_%d"):format(os.time() % 100000, i) })
    end

    local assigned = {}
    for i = 1, #officers do
        local mat = tostring(i)
        MiscB.Update([[
            UPDATE police_matricules SET matricule = ?, job_name = ? WHERE identifier = ?
        ]], { mat, job, officers[i].identifier })
        assigned[#assigned + 1] = {
            identifier = officers[i].identifier,
            name = ("%s %s"):format(officers[i].firstname or "", officers[i].lastname or ""),
            matricule = mat,
        }
    end

    broadcastUnits(job)
    TriggerClientEvent("mdtApple:update", -1, { type = "officers" })
    logMdt(xPlayer, "Matricules renumérotés", { count = #assigned, job = job })

    return { success = true, count = #assigned, officers = assigned }
end)

MiscB.Cb("police:units:matriculeGaps", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return { gaps = {} } end
    local gaps = listMatriculeGaps(MiscB.JobName(xPlayer) or "")
    return { gaps = gaps }
end)

AddEventHandler("vfw:setJob", function(source, job, previous)
    local xPlayer = VFW.GetPlayerFromId(source)
    if not xPlayer then return end

    if job and MiscB.IsLawEnforcement(xPlayer) then
        ensureMatricule(xPlayer)
    end

    -- Push live update to open MDTs
    local receivers = MiscB.PlayersWithJobs(MiscB.IsLawEnforcement(xPlayer) and MiscB.JobName(xPlayer) or (previous and previous.name))
    if type(receivers) == "table" then
        for i = 1, #receivers do
            TriggerClientEvent("mdtApple:update", receivers[i].source, {
                type = "citizen",
                identifier = xPlayer.identifier,
                job = job,
            })
            TriggerClientEvent("mdtApple:update", receivers[i].source, { type = "officers" })
        end
    end
end)

local mdtAlertSeq = 0
local mdtAlerts = {}
local gofastTracks = {} -- [src] = alertId

local function broadcastMdtAlert(alert)
    local players = GetPlayers()
    for i = 1, #players do
        local sid = tonumber(players[i])
        local xp = sid and VFW.GetPlayerFromId(sid)
        if xp and MiscB.IsLawEnforcement(xp) then
            TriggerClientEvent("mdtApple:alert", sid, alert)
        end
    end
end

local MDT_KIND_META = {
    gofast       = { label = "Go Fast",        group = "gofast",   sound = "Event_Start_Text",              soundSet = "GTAO_FM_Events_Soundset",              sprite = 225, color = 1,  waypoint = true },
    atm          = { label = "Braquage ATM",   group = "heist",    sound = "Lose_1st",                      soundSet = "GTAO_FM_Events_Soundset",              sprite = 434, color = 1,  waypoint = true },
    supermarket  = { label = "Superette",      group = "heist",    sound = "Lose_1st",                      soundSet = "GTAO_FM_Events_Soundset",              sprite = 52,  color = 1,  waypoint = true },
    fleeca       = { label = "Fleeca",         group = "heist",    sound = "CHECKPOINT_MISSED",             soundSet = "HUD_MINI_GAME_SOUNDSET",               sprite = 500, color = 1,  waypoint = true },
    pacific      = { label = "Pacific",        group = "heist",    sound = "CHECKPOINT_MISSED",             soundSet = "HUD_MINI_GAME_SOUNDSET",               sprite = 500, color = 1,  waypoint = true },
    jewelry      = { label = "Bijouterie",     group = "heist",    sound = "Lose_1st",                      soundSet = "GTAO_FM_Events_Soundset",              sprite = 617, color = 1,  waypoint = true },
    burglary     = { label = "Cambriolage",    group = "heist",    sound = "Beep_Red",                      soundSet = "HUD_FRONTEND_DEFAULT_SOUNDSET",        sprite = 40,  color = 5,  waypoint = true },
    drugdeal     = { label = "Deal drogue",    group = "drug",     sound = "Beep_Red",                      soundSet = "HUD_FRONTEND_DEFAULT_SOUNDSET",        sprite = 140, color = 2,  waypoint = false },
    vehicle_alarm= { label = "Alarme véhicule",group = "illegal",  sound = "Beep_Red",                      soundSet = "HUD_FRONTEND_DEFAULT_SOUNDSET",        sprite = 225, color = 47, waypoint = true },
    gunshot      = { label = "Coups de feu",   group = "gunshot",  sound = "Event_Start_Text",              soundSet = "GTAO_FM_Events_Soundset",              sprite = 432, color = 1,  waypoint = false },
    illegal      = { label = "Illégal",        group = "illegal",  sound = "Event_Start_Text",              soundSet = "GTAO_FM_Events_Soundset",              sprite = 161, color = 1,  waypoint = true },
}

local function asCoords(v)
    if type(v) ~= "table" then return nil end
    local x = tonumber(v.x or v[1])
    local y = tonumber(v.y or v[2])
    local z = tonumber(v.z or v[3]) or 0.0
    if not x or not y then return nil end
    return { x = x + 0.0, y = y + 0.0, z = z + 0.0 }
end

local function pushMdtAlert(kind, title, message, coords, extra)
    mdtAlertSeq = mdtAlertSeq + 1
    local meta = MDT_KIND_META[kind] or MDT_KIND_META.illegal
    local c = asCoords(coords) or { x = 0.0, y = 0.0, z = 0.0 }
    local alert = {
        id = mdtAlertSeq,
        kind = kind or "illegal",
        group = meta.group,
        title = title or meta.label or "Alerte",
        message = message or "",
        x = c.x, y = c.y, z = c.z,
        time = os.time(),
        status = "open", -- open | taken | done
        takenByUnitId = nil,
        takenByUnitName = nil,
        takenBySource = nil,
        takenByName = nil,
        sound = meta.sound,
        soundSet = meta.soundSet,
        sprite = meta.sprite,
        color = meta.color,
        waypoint = meta.waypoint == true,
    }
    if type(extra) == "table" then
        for k, v in pairs(extra) do alert[k] = v end
    end
    mdtAlerts[mdtAlertSeq] = alert
    broadcastMdtAlert(alert)
    -- Ping client dédié (son + blip + notif hors tablette)
    local players = GetPlayers()
    for i = 1, #players do
        local sid = tonumber(players[i])
        local xp = sid and VFW.GetPlayerFromId(sid)
        if xp and MiscB.IsLawEnforcement(xp) then
            TriggerClientEvent("mdtApple:illegalPing", sid, alert)
        end
    end
    return alert
end

MiscB.Cb("police:mdt:getAlerts", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return {} end
    local out = {}
    for _, a in pairs(mdtAlerts) do out[#out + 1] = a end
    table.sort(out, function(a, b) return (a.time or 0) > (b.time or 0) end)
    return out
end)

MiscB.Cb("police:mdt:getMapCompanies", function(source)
    local xPlayer = officer(source)
    if not xPlayer then return {} end
    local ok, list = pcall(function()
        return exports["core"]:PhoneCompanies()
    end)
    if not ok or type(list) ~= "table" then return {} end
    local out = {}
    for i = 1, #list do
        local c = list[i]
        if type(c) == "table" then
            local pos = c.position
            local x = pos and tonumber(pos.x) or nil
            local y = pos and tonumber(pos.y) or nil
            local z = pos and tonumber(pos.z) or nil
            out[#out + 1] = {
                id = tostring(c.name or c.label or i),
                name = c.name,
                label = c.label or c.name or "Entreprise",
                address = c.address or "",
                color = c.color or "#0a84ff",
                logo = c.logo,
                x = x,
                y = y,
                z = z,
                hasCoords = x ~= nil and y ~= nil,
            }
        end
    end
    return out
end)

local function broadcastAlertCleared(alertId, kind)
    local players = GetPlayers()
    for i = 1, #players do
        local sid = tonumber(players[i])
        local xp = sid and VFW.GetPlayerFromId(sid)
        if xp and MiscB.IsLawEnforcement(xp) then
            TriggerClientEvent("mdtApple:alert", sid, { id = alertId, kind = kind or "illegal", cleared = true })
            TriggerClientEvent("mdtApple:alertCleared", sid, alertId)
            if kind == "gofast" then
                TriggerClientEvent("mdtApple:gofastClear", sid, alertId)
            end
        end
    end
end

local function finishMdtAlert(source, alertId)
    local xPlayer = officer(source)
    if not xPlayer then return { success = false, error = "unauthorized" } end
    local id = tonumber(alertId)
    local alert = id and mdtAlerts[id] or nil
    if not alert then return { success = false, error = "missing" } end

    local myUnitId = playerUnits[source]
    if not myUnitId or tonumber(alert.takenByUnitId) ~= tonumber(myUnitId) then
        return { success = false, error = "not_owner", message = "Seule la patrouille qui a pris l'alerte peut la terminer." }
    end

    local kind = alert.kind
    mdtAlerts[id] = nil
    -- Stop gofast track si lié
    for src, aid in pairs(gofastTracks) do
        if tonumber(aid) == id then
            gofastTracks[src] = nil
        end
    end
    broadcastAlertCleared(id, kind)
    return { success = true, id = id }
end

MiscB.Cb("police:mdt:takeAlert", function(source, data)
    local xPlayer = officer(source)
    if not xPlayer then return { success = false, error = "unauthorized" } end
    local id = tonumber(type(data) == "table" and (data.id or data.alertId) or data)
    local alert = id and mdtAlerts[id] or nil
    if not alert then return { success = false, error = "missing" } end
    if alert.status == "taken" and alert.takenByUnitId then
        return {
            success = false,
            error = "already_taken",
            message = ("Déjà prise par %s"):format(tostring(alert.takenByUnitName or "une patrouille")),
        }
    end

    local myUnitId = playerUnits[source]
    if not myUnitId or not units[myUnitId] then
        return { success = false, error = "no_patrol", message = "Rejoins une patrouille avant de prendre l'alerte." }
    end

    local unit = units[myUnitId]
    alert.status = "taken"
    alert.takenByUnitId = myUnitId
    alert.takenByUnitName = unit.name or ("Patrouille #" .. tostring(myUnitId))
    alert.takenBySource = source
    alert.takenByName = MiscB.CharName(xPlayer)
    alert.takenAt = os.time()
    if unit.status then unit.status = "en intervention" end

    broadcastMdtAlert(alert)
    broadcastUnits(MiscB.JobName(xPlayer))
    return { success = true, alert = alert }
end)

MiscB.Cb("police:mdt:finishAlert", function(source, data)
    local id = tonumber(type(data) == "table" and (data.id or data.alertId) or data)
    return finishMdtAlert(source, id)
end)

-- Legacy: clear = finish si autorisé, sinon refus
RegisterNetEvent("police:mdt:clearAlert", function(alertId)
    local source = source
    finishMdtAlert(source, alertId)
end)

-- Toutes les alertes illégales (IL.AlertPolice) → MDT + notif sonore
AddEventHandler("core:illegal:policeAlert", function(eventName, a, b, c)
    if type(eventName) ~= "string" then return end
    local kind, title, message, coords

    if eventName == "core:atm:policeAlert" then
        kind, title, message, coords = "atm", "Braquage ATM", "Un distributeur est en cours de braquage", asCoords(a)
    elseif eventName == "core:supermarket:policeAlert" then
        kind = "supermarket"
        title = "Braquage superette"
        message = ("Braquage superette signalé (#%s)"):format(tostring(a or "?"))
        coords = asCoords(b)
    elseif eventName == "core:fleeca:createPoliceBlip" then
        kind = "fleeca"
        title = "Braquage Fleeca"
        local pos = asCoords(c) or asCoords(b)
        local name = type(c) == "table" and c.name or nil
        message = name and ("Fleeca — %s"):format(tostring(name)) or ("Fleeca #%s"):format(tostring(a or "?"))
        coords = pos
    elseif eventName == "core:pacific:createPoliceBlip" then
        kind, title, message, coords = "pacific", "Pacific Standard", "Braquage de la Pacific Standard en cours", asCoords(a)
    elseif eventName == "core:jewelry:createPoliceBlip" then
        kind, title, message, coords = "jewelry", "Bijouterie", "Braquage de bijouterie en cours", asCoords(a)
    elseif eventName == "core:burglary:createPoliceBlip" then
        kind = "burglary"
        title = "Cambriolage"
        message = ("Cambriolage domicile (#%s)"):format(tostring(a or "?"))
        coords = asCoords(b)
    elseif eventName == "core:drugdealing:policeAlert" then
        kind, title, message, coords = "drugdeal", "Deal de drogue", "Vente de drogue signalée par un civil", asCoords(a)
    elseif eventName == "core:police:vehicleAlarmAlert" then
        kind, title, message, coords = "vehicle_alarm", "Alarme véhicule", "Alarme véhicule déclenchée", asCoords(a)
    else
        return -- events non mappés (blips custom hors MDT)
    end

    if not coords then return end
    pushMdtAlert(kind, title, message, coords)
end)

-- Gunshots (non-police) → MDT map (runs in addition to SASP dispatch)
RegisterNetEvent("dispatch:server:gunshotAlert", function(data)
    local src = source
    local xPlayer = VFW.GetPlayerFromId(src)
    if xPlayer and MiscB.IsLawEnforcement(xPlayer) and MiscB.OnDuty(xPlayer) then
        return -- ignore on-duty police shots
    end
    local coords = type(data) == "table" and (data.coords or data) or nil
    local x = type(coords) == "table" and (coords.x or coords[1]) or nil
    local y = type(coords) == "table" and (coords.y or coords[2]) or nil
    local z = type(coords) == "table" and (coords.z or coords[3]) or nil
    if not x then
        local ped = GetPlayerPed(src)
        if ped and ped ~= 0 then
            local c = GetEntityCoords(ped)
            x, y, z = c.x, c.y, c.z
        end
    end
    if not x then return end
    pushMdtAlert("gunshot", "Coups de feu", "Tirs signalés — civils / hors service", { x = x + 0.0, y = y + 0.0, z = (z or 0.0) + 0.0 })
end)

-- GoFast → MDT + ping GPS police toutes les 10s (même tablette fermée)
local function clearGofastTrack(src)
    local alertId = gofastTracks[src]
    if not alertId then return end
    gofastTracks[src] = nil
    local alert = mdtAlerts[alertId]
    if alert then
        mdtAlerts[alertId] = nil
        broadcastMdtAlert({ id = alertId, kind = "gofast", cleared = true, title = "Go Fast terminé" })
    end
    local players = GetPlayers()
    for i = 1, #players do
        local sid = tonumber(players[i])
        local xp = sid and VFW.GetPlayerFromId(sid)
        if xp and MiscB.IsLawEnforcement(xp) then
            TriggerClientEvent("mdtApple:gofastClear", sid, alertId)
        end
    end
end

local function gofastCoords(src)
    local ped = GetPlayerPed(src)
    if not ped or ped == 0 then return nil end
    local veh = GetVehiclePedIsIn(ped, false)
    local ent = (veh and veh ~= 0) and veh or ped
    local c = GetEntityCoords(ent)
    if not c then return nil end
    return { x = c.x + 0.0, y = c.y + 0.0, z = c.z + 0.0 }
end

local function broadcastGofastPing(alert, isUpdate)
    local meta = MDT_KIND_META.gofast
    local players = GetPlayers()
    for i = 1, #players do
        local sid = tonumber(players[i])
        local xp = sid and VFW.GetPlayerFromId(sid)
        if xp and MiscB.IsLawEnforcement(xp) then
            TriggerClientEvent("mdtApple:alert", sid, alert)
            TriggerClientEvent("mdtApple:gofastPing", sid, {
                id = alert.id,
                kind = "gofast",
                group = "gofast",
                title = alert.title,
                message = alert.message,
                x = alert.x,
                y = alert.y,
                z = alert.z,
                sound = meta.sound,
                soundSet = meta.soundSet,
                sprite = meta.sprite,
                color = meta.color,
                waypoint = true,
                update = isUpdate == true,
            })
        end
    end
end

AddEventHandler("core:gofast:startMission", function(region, category)
    local src = source
    if gofastTracks[src] then return end
    CreateThread(function()
        Wait(500) -- laisse le spawn véhicule se faire
        local c = gofastCoords(src)
        if not c then return end
        local meta = MDT_KIND_META.gofast
        mdtAlertSeq = mdtAlertSeq + 1
        local alert = {
            id = mdtAlertSeq,
            kind = "gofast",
            group = "gofast",
            title = "Go Fast",
            message = ("Suspect Go Fast signalé (%s / %s)"):format(tostring(region or "?"), tostring(category or "?")),
            x = c.x, y = c.y, z = c.z,
            time = os.time(),
            status = "open",
            takenByUnitId = nil,
            takenByUnitName = nil,
            takenBySource = nil,
            takenByName = nil,
            sound = meta.sound,
            soundSet = meta.soundSet,
            sprite = meta.sprite,
            color = meta.color,
            waypoint = true,
        }
        mdtAlerts[alert.id] = alert
        gofastTracks[src] = alert.id
        broadcastGofastPing(alert, false)
    end)
end)

AddEventHandler("core:gofast:missionEnded", function(src)
    src = tonumber(src)
    if src then clearGofastTrack(src) end
end)

CreateThread(function()
    while true do
        Wait(10000)
        local dead = {}
        for src, alertId in pairs(gofastTracks) do
            local ped = GetPlayerPed(src)
            if not ped or ped == 0 then
                dead[#dead + 1] = src
            else
                local c = gofastCoords(src)
                local alert = mdtAlerts[alertId]
                if c and alert then
                    alert.x, alert.y, alert.z = c.x, c.y, c.z
                    alert.time = os.time()
                    alert.message = "Position mise à jour — poursuite en cours"
                    broadcastGofastPing(alert, true)
                elseif not alert then
                    dead[#dead + 1] = src
                end
            end
        end
        for i = 1, #dead do clearGofastTrack(dead[i]) end
    end
end)

-- After PPA / records / wanted: notify MDTs
local function pushCitizenUpdate(identifier)
    local players = GetPlayers()
    for i = 1, #players do
        local sid = tonumber(players[i])
        local xp = sid and VFW.GetPlayerFromId(sid)
        if xp and MiscB.IsLawEnforcement(xp) then
            TriggerClientEvent("mdtApple:update", sid, { type = "citizen", identifier = identifier })
        end
    end
end

AddEventHandler("police:mdt:pushCitizen", function(identifier)
    if type(identifier) == "string" then pushCitizenUpdate(identifier) end
end)

print("^2[police]^7 MDT Apple extensions loaded (matricule/alerts/units)")

