(function () {
  "use strict";
  if (window.__mdtAppleBooted) return;
  window.__mdtAppleBooted = true;

  var RES = (typeof GetParentResourceName === "function" && GetParentResourceName()) || "core";
  var LS_WALL = "mdtAppleWallpaper";
  var LS_WALL_URL = "mdtAppleWallpaperUrl";
  var LS_NAME = "mdtAppleDeviceName";
  var LS_BRIGHT = "mdtAppleBrightness";
  var LS_TEXT = "mdtAppleTextSize";
  var LS_SOUND = "mdtAppleSound";
  var LS_LOCK = "mdtAppleAutoLock";
  var LS_NOTES = "mdtAppleNotes";
  var LS_CAL = "mdtAppleCalendar";
  var LS_ALARMS = "mdtAppleAlarms";
  var LS_DARK = "mdtAppleDark";
  var LS_REDUCE = "mdtAppleReduceMotion";
  var LS_NOTIF = "mdtAppleNotif";
  var LS_FRAME = "mdtAppleFrame";

  var WALLS = [
    { id: "midnight", label: "Minuit", css: "linear-gradient(145deg,#1b2735 0%,#090a0f 40%,#2b1b4d 100%)" },
    { id: "ocean", label: "Océan", css: "linear-gradient(160deg,#0a84ff 0%,#003a7a 45%,#001428 100%)" },
    { id: "sunset", label: "Coucher", css: "linear-gradient(145deg,#ff9f0a 0%,#ff453a 40%,#2c0b3a 100%)" },
    { id: "forest", label: "Forêt", css: "linear-gradient(160deg,#30d158 0%,#0b3d2a 50%,#061810 100%)" },
    { id: "violet", label: "Violet", css: "linear-gradient(150deg,#bf5af2 0%,#5856d6 45%,#1a1030 100%)" },
    { id: "noir", label: "Noir", css: "linear-gradient(180deg,#2c2c2e,#000)" },
    { id: "sand", label: "Sable", css: "linear-gradient(160deg,#f5e6c8 0%,#c4a484 40%,#5c4033 100%)" },
    { id: "ice", label: "Glace", css: "linear-gradient(160deg,#e8f4ff 0%,#64d2ff 35%,#0a3a5c 100%)" },
    { id: "rose", label: "Rose", css: "linear-gradient(150deg,#ffd1dc 0%,#ff2d55 40%,#4a0018 100%)" },
  ];

  function svgIcon(bg1, bg2, inner) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop stop-color="' + bg1 + '"/><stop offset="1" stop-color="' + bg2 + '"/>' +
      "</linearGradient></defs>" +
      '<rect width="128" height="128" rx="28" fill="url(#g)"/>' +
      inner +
      "</svg>";
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }
  var ICONS = {
    mdt: svgIcon("#5ac8fa", "#0a84ff",
      '<path fill="#fff" d="M64 22l28 12v28c0 22-12 36-28 44-16-8-28-22-28-44V34l28-12z"/>' +
      '<path fill="#0a84ff" d="M64 38l16 7v16c0 12-7 20-16 24-9-4-16-12-16-24V45l16-7z" opacity=".9"/>'),
    messages: svgIcon("#63e6a0", "#30d158",
      '<rect x="24" y="30" width="80" height="54" rx="18" fill="#fff"/>' +
      '<path fill="#fff" d="M44 84l12-12h20"/>' +
      '<circle cx="48" cy="57" r="5" fill="#30d158"/><circle cx="64" cy="57" r="5" fill="#30d158"/><circle cx="80" cy="57" r="5" fill="#30d158"/>'),
    maps: svgIcon("#64d2ff", "#0a84ff",
      '<path fill="#34c759" d="M20 28l30-8 28 10 30-8v80l-30 8-28-10-30 8z" opacity=".95"/>' +
      '<path fill="#ffcc00" d="M50 20l28 10v80l-28-10z" opacity=".55"/>' +
      '<circle cx="64" cy="58" r="14" fill="#ff3b30"/><circle cx="64" cy="58" r="6" fill="#fff"/>'),
    notes: svgIcon("#ffe14d", "#ffd60a",
      '<rect x="28" y="22" width="72" height="84" rx="10" fill="#fff"/>' +
      '<rect x="28" y="22" width="72" height="18" fill="#ff9f0a"/>' +
      '<path stroke="#d1d1d6" stroke-width="4" d="M40 56h48M40 70h48M40 84h32"/>'),
    calendar: svgIcon("#ff6961", "#ff3b30",
      '<rect x="22" y="30" width="84" height="76" rx="14" fill="#fff"/>' +
      '<rect x="22" y="30" width="84" height="22" fill="#ff3b30"/>' +
      '<text x="64" y="88" text-anchor="middle" font-size="42" font-family="system-ui" font-weight="700" fill="#1c1c1e">' +
      String(new Date().getDate()) + "</text>"),
    photos: svgIcon("#ff9fce", "#bf5af2",
      '<circle cx="46" cy="52" r="18" fill="#ff2d55"/><circle cx="78" cy="46" r="16" fill="#ff9f0a"/>' +
      '<circle cx="70" cy="74" r="20" fill="#0a84ff"/><circle cx="48" cy="78" r="14" fill="#30d158"/>'),
    camera: svgIcon("#d1d1d6", "#8e8e93",
      '<rect x="22" y="40" width="84" height="56" rx="14" fill="#2c2c2e"/>' +
      '<rect x="48" y="30" width="32" height="14" rx="4" fill="#2c2c2e"/>' +
      '<circle cx="64" cy="68" r="18" fill="#636366"/><circle cx="64" cy="68" r="10" fill="#1c1c1e"/>' +
      '<circle cx="92" cy="52" r="5" fill="#ffd60a"/>'),
    safari: svgIcon("#5ac8fa", "#007aff",
      '<circle cx="64" cy="64" r="36" fill="#fff"/>' +
      '<path fill="#ff3b30" d="M64 34l10 40-40 10 40-10 10-40z"/>' +
      '<circle cx="64" cy="64" r="6" fill="#fff"/>'),
    weather: svgIcon("#64d2ff", "#5ac8fa",
      '<circle cx="52" cy="52" r="20" fill="#ffd60a"/>' +
      '<ellipse cx="78" cy="72" rx="28" ry="18" fill="#fff"/><ellipse cx="54" cy="76" rx="22" ry="14" fill="#f2f2f7"/>'),
    clock: svgIcon("#1c1c1e", "#000000",
      '<circle cx="64" cy="64" r="40" fill="#2c2c2e" stroke="#fff" stroke-width="4"/>' +
      '<path stroke="#fff" stroke-width="5" stroke-linecap="round" d="M64 64V40"/><path stroke="#ff453a" stroke-width="4" stroke-linecap="round" d="M64 64l22 14"/>' +
      '<circle cx="64" cy="64" r="4" fill="#fff"/>'),
    files: svgIcon("#5ac8fa", "#007aff",
      '<path fill="#fff" d="M30 38c0-6 4-10 10-10h22l12 12h24c6 0 10 4 10 10v48c0 6-4 10-10 10H40c-6 0-10-4-10-10V38z"/>' +
      '<path fill="#d1eaff" d="M30 58h68v40c0 6-4 10-10 10H40c-6 0-10-4-10-10V58z"/>'),
    settings: svgIcon("#d1d1d6", "#8e8e93",
      '<circle cx="64" cy="64" r="16" fill="none" stroke="#fff" stroke-width="8"/>' +
      '<g fill="#fff">' +
      '<rect x="58" y="18" width="12" height="22" rx="4"/><rect x="58" y="88" width="12" height="22" rx="4"/>' +
      '<rect x="18" y="58" width="22" height="12" rx="4"/><rect x="88" y="58" width="22" height="12" rx="4"/>' +
      '<rect x="30" y="30" width="12" height="22" rx="4" transform="rotate(-45 36 41)"/>' +
      '<rect x="86" y="76" width="12" height="22" rx="4" transform="rotate(-45 92 87)"/>' +
      '<rect x="76" y="30" width="12" height="22" rx="4" transform="rotate(45 82 41)"/>' +
      '<rect x="30" y="76" width="12" height="22" rx="4" transform="rotate(45 36 87)"/>' +
      "</g>"),
  };

  function nui(name, data) {
    return fetch("https://" + RES + "/" + name, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify(data == null ? {} : data),
    }).then(function (r) {
      return r.text().then(function (t) {
        if (!t) return null;
        try { return JSON.parse(t); } catch (_) { return t; }
      });
    }).catch(function () { return null; });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function nameOf(c) {
    if (!c) return "—";
    return [c.firstname || c.firstName, c.lastname || c.lastName].filter(Boolean).join(" ") || c.name || c.citizen_name || "Inconnu";
  }
  function initials(n) {
    var p = String(n || "?").trim().split(/\s+/);
    return (((p[0] && p[0][0]) || "?") + ((p[1] && p[1][0]) || "")).toUpperCase();
  }
  function nowStamp() {
    var n = new Date();
    return n.toLocaleString("fr-FR");
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (_) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function loadWallId() { return lsGet(LS_WALL, "midnight"); }
  function saveWallId(id) { lsSet(LS_WALL, id); }
  function loadWallUrl() { return lsGet(LS_WALL_URL, ""); }
  function saveWallUrl(u) { lsSet(LS_WALL_URL, u || ""); }
  function deviceName() { return lsGet(LS_NAME, "iPad Police"); }
  function saveDeviceName(n) { lsSet(LS_NAME, n); }
  function noteId() {
    return "n_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }
  function normalizeNote(raw, i) {
    if (!raw || typeof raw !== "object") return null;
    var text = String(raw.text || raw.body || "");
    var title = String(raw.title || "").trim();
    if (!title) {
      var first = text.trim().split(/\n/)[0] || "";
      title = first.slice(0, 48) || "Nouvelle note";
    }
    return {
      id: String(raw.id || ("legacy_" + i)),
      title: title,
      text: text,
      at: raw.at || raw.created || nowStamp(),
      updated: raw.updated || raw.at || nowStamp(),
      pinned: !!raw.pinned,
      color: raw.color || "yellow",
    };
  }
  function loadNotes() {
    var raw;
    try { raw = JSON.parse(localStorage.getItem(LS_NOTES) || "[]"); } catch (_) { raw = []; }
    if (!Array.isArray(raw)) return [];
    var list = [];
    for (var i = 0; i < raw.length; i++) {
      var n = normalizeNote(raw[i], i);
      if (n) list.push(n);
    }
    list.sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return String(b.updated || "").localeCompare(String(a.updated || ""));
    });
    return list;
  }
  function saveNotes(list) { try { localStorage.setItem(LS_NOTES, JSON.stringify(list || [])); } catch (_) {} }
  function getNoteById(id) {
    return loadNotes().find(function (n) { return String(n.id) === String(id); }) || null;
  }
  function upsertNote(note) {
    var list = loadNotes();
    var idx = list.findIndex(function (n) { return String(n.id) === String(note.id); });
    if (idx >= 0) list[idx] = note;
    else list.unshift(note);
    saveNotes(list.slice(0, 80));
    return note;
  }
  function deleteNoteById(id) {
    saveNotes(loadNotes().filter(function (n) { return String(n.id) !== String(id); }));
  }
  function filteredNotes() {
    var q = String(state.notesQuery || "").trim().toLowerCase();
    return loadNotes().filter(function (n) {
      if (!q) return true;
      return ((n.title || "") + " " + (n.text || "")).toLowerCase().indexOf(q) !== -1;
    });
  }
  function notePreview(text) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    if (!t) return "Aucun contenu";
    return t.length > 90 ? t.slice(0, 90) + "…" : t;
  }
  var NOTE_COLORS = [
    { id: "yellow", label: "Jaune", bg: "#ffd60a", soft: "rgba(255,214,10,.16)" },
    { id: "orange", label: "Orange", bg: "#ff9f0a", soft: "rgba(255,159,10,.16)" },
    { id: "blue", label: "Bleu", bg: "#0a84ff", soft: "rgba(10,132,255,.16)" },
    { id: "green", label: "Vert", bg: "#30d158", soft: "rgba(48,209,88,.16)" },
    { id: "purple", label: "Violet", bg: "#bf5af2", soft: "rgba(191,90,242,.16)" },
    { id: "pink", label: "Rose", bg: "#ff375f", soft: "rgba(255,55,95,.16)" },
  ];
  function noteColorMeta(id) {
    return NOTE_COLORS.find(function (c) { return c.id === id; }) || NOTE_COLORS[0];
  }

  var NAV = [
    { id: "citizens", label: "Citoyens", ico: "👤", group: null },
    { id: "officers", label: "Effectifs", ico: "👮", group: null },
    { id: "dispatch", label: "Dispatch", ico: "📡", group: null },
    { id: "alerts", label: "Carte alertes", ico: "🗺", group: null },
    { id: "vehicles", label: "Véhicules", ico: "🚗", group: null },
    { id: "casier", label: "Casier judiciaire", ico: "📁", group: "REGISTRES", form: "criminal_record", prefix: "CJ" },
    { id: "intervention", label: "Rapports d'intervention", ico: "🚔", group: "REGISTRES", form: "intervention_report", prefix: "RI" },
    { id: "arrest", label: "Rapports d'arrestation", ico: "📝", group: "REGISTRES", form: "arrest_report", prefix: "RA" },
    { id: "complaints", label: "Registre de plaintes", ico: "📣", group: "REGISTRES", form: "complaint", prefix: "PL" },
    { id: "depositions", label: "Dépositions", ico: "🎤", group: "REGISTRES", form: "deposition", prefix: "DP" },
    { id: "warrants", label: "Mandats", ico: "⚖", group: "REGISTRES", form: "warrant", prefix: "MD" },
    { id: "codepenal", label: "Code pénal", ico: "📕", group: "REGISTRES" },
    { id: "wanted", label: "Recherches", ico: "⚠", group: "OUTILS" },
    { id: "bracelets", label: "Bracelets", ico: "📍", group: "OUTILS" },
    { id: "permissions", label: "Permissions", ico: "🔑", group: "OUTILS", bossOnly: true },
  ];

  var RECORD_MAP = {
    casier: { get: "police:getCasier", create: "police:createCriminalRecord", form: "criminal_record", title: "Casier judiciaire", prefix: "CJ", casier: true },
    intervention: { get: "police:getIntervention", create: "police:createInterventionReport", form: "intervention_report", title: "Rapport d'intervention", prefix: "RI", intervention: true },
    arrest: { get: "police:getArrest", create: "police:createArrestReport", form: "arrest_report", title: "Rapport d'arrestation", prefix: "RA", arrest: true },
    complaints: { get: "police:getComplaint", create: "police:createComplaint", form: "complaint", title: "Plainte", prefix: "PL", complaint: true },
    depositions: { get: "police:getDeposition", create: "police:createDeposition", form: "deposition", title: "Déposition", prefix: "DP", deposition: true },
  };

  var state = {
    open: false,
    mode: "launcher", // launcher | settings | mdt | form | app
    settingsTab: "wallpaper",
    app: null,
    page: "citizens",
    data: null,
    dashboard: null,
    officers: [],
    citizens: [],
    citizenQuery: "",
    selected: null,
    records: [],
    recordTab: "casier",
    casierSummary: { total: 0, active: 0, sealed: 0, minor: 0, major: 0, crime: 0, jailMonths: 0 },
    casierFilter: "all",
    casierSelectedId: null,
    casierQuery: "",
    intervSummary: { total: 0, open: 0, closed: 0, archived: 0, high: 0, normal: 0, low: 0 },
    intervFilter: "all",
    intervSelectedId: null,
    intervQuery: "",
    arrestSummary: { total: 0, open: 0, closed: 0, archived: 0, jailMonths: 0 },
    arrestFilter: "all",
    arrestSelectedId: null,
    arrestQuery: "",
    complaintSummary: { total: 0, open: 0, closed: 0, archived: 0, rejected: 0 },
    complaintFilter: "all",
    complaintSelectedId: null,
    complaintQuery: "",
    depositionSummary: { total: 0, open: 0, closed: 0, archived: 0 },
    depositionFilter: "all",
    depositionSelectedId: null,
    depositionQuery: "",
    warrantSummary: { total: 0, open: 0, closed: 0, executed: 0, cancelled: 0 },
    warrantFilter: "all",
    warrantSelectedId: null,
    warrantQuery: "",
    codePenal: { items: [], categories: [], canEdit: false },
    codePenalQuery: "",
    codePenalFilter: "all",
    vehicles: [],
    vehicleQuery: "",
    warrants: [],
    bracelets: [],
    braceletSelectedId: null,
    braceletQuery: "",
    braceletFollow: true,
    _braceletMarkers: null,
    dossiers: [],
    units: [],
    myUnitId: null,
    unitsIsBoss: false,
    canManagePatrols: false,
    matriculeGaps: [],
    selectedUnitId: null,
    patrolDraft: { name: "", members: {} },
    gradePermCards: [],
    selectedPermGrade: null,
    alerts: [],
    alertMapTab: "all",
    alertMapQuery: "",
    alertMapLayer: "satellite",
    companies: [],
    plansQuery: "",
    _alertMap: null,
    _alertMarkers: null,
    _companyMarkers: null,
    _alertPlayerMarker: null,
    selectedRecord: null,
    vehicleSelected: null,
    liveTimer: null,
    braceletTimer: null,
    fineTypes: [],
    form: null,
    modal: null,
    clock: null,
    wallId: loadWallId(),
    wallUrl: loadWallUrl(),
    brightness: Number(lsGet(LS_BRIGHT, "100")) || 100,
    textSize: Number(lsGet(LS_TEXT, "100")) || 100,
    sound: Number(lsGet(LS_SOUND, "70")) || 70,
    autoLock: lsGet(LS_LOCK, "2 min"),
    darkMode: lsGet(LS_DARK, "1") === "1",
    reduceMotion: lsGet(LS_REDUCE, "0") === "1",
    notif: lsGet(LS_NOTIF, "1") === "1",
    noteDraft: "",
    notesQuery: "",
    noteSelectedId: null,
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    calSelected: null,
    clockTab: "world",
    _sw: { running: false, startedAt: 0, elapsed: 0, laps: [], tick: null },
    _timer: { running: false, leftMs: 5 * 60 * 1000, totalMs: 5 * 60 * 1000, endsAt: 0, tick: null },
  };

  var host = document.getElementById("mdt-apple-host");
  if (!host) { host = document.createElement("div"); host.id = "mdt-apple-host"; }
  host.innerHTML =
    '<div class="mdt-frame">' +
      '<div class="mdt-frame-skin" aria-hidden="true"></div>' +
      '<div class="mdt-frame-screen" id="mdt-screen">' +
        '<div class="mdt-statusbar">' +
          '<div class="l"><span id="mdt-clock">—</span></div>' +
          '<div class="r"><span id="mdt-devname">' + esc(deviceName()) + '</span><span>Wi‑Fi</span><span class="batt"><i></i></span>' +
            '<button type="button" id="mdt-min" title="Cacher (bouger) — G pour réafficher" aria-label="Cacher la tablette">−</button>' +
            '<button type="button" id="mdt-frame-toggle" title="Châssis Apple / Getac" aria-label="Changer le châssis">▣</button>' +
            '<button type="button" id="mdt-pwr" title="Éteindre">⏻</button></div>' +
        "</div>" +
        '<div class="mdt-body" id="mdt-body"></div>' +
        '<div class="mdt-homebar"><i id="mdt-pill" title="Accueil"></i></div>' +
        '<div id="mdt-modals"></div>' +
      "</div>" +
    "</div>";
  if (!host.parentNode || host.parentNode.id === "nui-host") document.body.appendChild(host);

  function frameVariant() {
    var v = lsGet(LS_FRAME, "apple");
    return v === "getac" ? "getac" : "apple";
  }
  function getacFrameUrl() {
    try {
      var base = (document.baseURI || window.location.href || "").split("?")[0];
      if (base && /index\.html$/i.test(base)) {
        return base.replace(/index\.html$/i, "mdt-apple/getac-frame.png");
      }
    } catch (_) {}
    return "./mdt-apple/getac-frame.png";
  }
  function sizeGetacFrame() {
    var frame = host.querySelector(".mdt-frame");
    if (!frame) return;
    if (!host.classList.contains("frame-getac")) {
      frame.style.width = "";
      frame.style.height = "";
      return;
    }
    var maxW = Math.min(window.innerWidth * 0.98, 1600);
    var maxH = window.innerHeight * 0.97;
    var w = maxW;
    var h = w * (408 / 612);
    if (h > maxH) {
      h = maxH;
      w = h * (612 / 408);
    }
    frame.style.width = Math.round(w) + "px";
    frame.style.height = Math.round(h) + "px";
  }
  function applyFrameVariant(variant) {
    variant = variant === "getac" ? "getac" : "apple";
    lsSet(LS_FRAME, variant);
    host.classList.toggle("frame-getac", variant === "getac");
    host.classList.toggle("frame-apple", variant !== "getac");
    var skin = host.querySelector(".mdt-frame-skin");
    if (skin) {
      skin.style.backgroundImage = variant === "getac" ? ('url("' + getacFrameUrl() + '?v=2")') : "none";
    }
    var btn = document.getElementById("mdt-frame-toggle");
    if (btn) {
      btn.classList.toggle("on", variant === "getac");
      btn.title = variant === "getac" ? "Châssis Getac (cliquer pour Apple)" : "Châssis Apple (cliquer pour Getac)";
      btn.textContent = variant === "getac" ? "▣" : "▢";
    }
    sizeGetacFrame();
  }
  applyFrameVariant(frameVariant());
  window.addEventListener("resize", function () {
    if (host.classList.contains("frame-getac")) sizeGetacFrame();
  });

  // HUD alertes police dédié (visible même tablette fermée, hors notifs générales)
  var policeAlertHud = document.getElementById("police-alert-hud");
  if (!policeAlertHud) {
    policeAlertHud = document.createElement("div");
    policeAlertHud.id = "police-alert-hud";
    policeAlertHud.setAttribute("aria-live", "polite");
    document.body.appendChild(policeAlertHud);
  }
  var policeAlertTimers = {};

  function policeAlertKindClass(kind) {
    if (kind === "gofast" || kind === "gunshot") return "is-gofast";
    if (kind === "drugdeal" || kind === "drug") return "is-drug";
    if (kind === "fleeca" || kind === "pacific" || kind === "jewelry" || kind === "supermarket" || kind === "atm" || kind === "burglary") return "is-heist";
    return "";
  }

  function dismissPoliceToast(id, immediate) {
    if (id == null) return;
    var key = String(id);
    var card = policeAlertHud.querySelector('[data-police-toast="' + key + '"]');
    if (policeAlertTimers[key]) {
      clearTimeout(policeAlertTimers[key]);
      delete policeAlertTimers[key];
    }
    if (!card) return;
    if (immediate) {
      if (card.parentNode) card.parentNode.removeChild(card);
      return;
    }
    card.classList.add("is-out");
    setTimeout(function () {
      if (card.parentNode) card.parentNode.removeChild(card);
    }, 220);
  }

  function showPoliceToast(data) {
    if (!data || !policeAlertHud) return;
    var id = data.id != null ? data.id : ("t-" + Date.now());
    var key = String(id);
    dismissPoliceToast(key, true);
    var kind = data.kind || "illegal";
    var meta = ALERT_KIND_META[kind] || ALERT_KIND_META.illegal || {};
    var card = document.createElement("div");
    card.className = "police-alert-card " + policeAlertKindClass(kind) + (data.cleared ? " is-cleared" : "");
    card.setAttribute("data-police-toast", key);
    if (data.x != null) card.setAttribute("data-x", String(data.x));
    if (data.y != null) card.setAttribute("data-y", String(data.y));
    card.innerHTML =
      '<div class="police-alert-top">' +
        '<span class="police-alert-kicker">' + esc(data.subtitle || "Alerte police") + "</span>" +
        '<span class="police-alert-kind">' + esc(meta.label || kind) + "</span>" +
      "</div>" +
      '<div class="police-alert-title">' + esc(data.title || "Alerte") + "</div>" +
      '<p class="police-alert-msg">' + esc(data.message || "") + "</p>" +
      '<div class="police-alert-actions">' +
        (data.x != null && data.y != null && !data.cleared
          ? '<button type="button" class="gps" data-police-gps="' + esc(key) + '">GPS</button>'
          : "") +
        '<button type="button" class="dismiss" data-police-dismiss="' + esc(key) + '">Fermer</button>' +
      "</div>";
    policeAlertHud.insertBefore(card, policeAlertHud.firstChild);
    while (policeAlertHud.children.length > 4) {
      policeAlertHud.removeChild(policeAlertHud.lastChild);
    }
    var dur = Number(data.duration) || 12000;
    if (dur > 0) {
      policeAlertTimers[key] = setTimeout(function () { dismissPoliceToast(key); }, dur);
    }
  }

  policeAlertHud.addEventListener("click", function (e) {
    var gps = e.target.closest("[data-police-gps]");
    if (gps) {
      var gcard = gps.closest(".police-alert-card");
      if (gcard) {
        var x = Number(gcard.getAttribute("data-x"));
        var y = Number(gcard.getAttribute("data-y"));
        if (isFinite(x) && isFinite(y)) nui("police:mdt:setWaypoint", { x: x, y: y });
      }
      return;
    }
    var dis = e.target.closest("[data-police-dismiss]");
    if (dis) dismissPoliceToast(dis.getAttribute("data-police-dismiss"));
  });

  var body = document.getElementById("mdt-body");
  var screen = document.getElementById("mdt-screen");

  function applyWallpaper() {
    if (!screen) return;
    var isHome = state.mode === "launcher";
    host.classList.toggle("mdt-mode-home", isHome);
    host.classList.toggle("mdt-mode-app", !isHome);
    screen.classList.toggle("is-home", isHome);
    screen.classList.toggle("is-app", !isHome);

    // Accueil = fond d'écran. MDT / apps / réglages = fond opaque (plus de fuite du wallpaper).
    if (isHome) {
      if (state.wallId === "custom" && state.wallUrl) {
        screen.style.setProperty("--wall", 'url("' + state.wallUrl.replace(/"/g, '\\"') + '") center / cover no-repeat');
      } else {
        var w = WALLS.find(function (x) { return x.id === state.wallId; }) || WALLS[0];
        screen.style.setProperty("--wall", w.css);
      }
      screen.style.background = "";
    } else {
      screen.style.setProperty("--wall", "#000");
      screen.style.background = "#000";
    }
    screen.style.setProperty("--bright", String(Math.max(35, Math.min(100, state.brightness)) / 100));
    screen.style.setProperty("--text-scale", String(Math.max(85, Math.min(130, state.textSize)) / 100));
    host.classList.toggle("reduce-motion", !!state.reduceMotion);
  }
  applyWallpaper();

  function setOpen(on) {
    state.open = !!on;
    if (typeof window.__mdtAppleForceOpen === "function") window.__mdtAppleForceOpen(on);
    else {
      host.classList.toggle("open", on);
      host.style.setProperty("display", on ? "grid" : "none", "important");
      host.style.setProperty("visibility", on ? "visible" : "hidden", "important");
      host.style.setProperty("opacity", on ? "1" : "0", "important");
      host.style.setProperty("pointer-events", on ? "auto" : "none", "important");
      host.style.setProperty("z-index", "2147483646", "important");
      host.style.setProperty("position", "fixed", "important");
      host.style.setProperty("inset", "0", "important");
    }
    if (on) {
      tick();
      if (!state.clock) state.clock = setInterval(tick, 1000);
      sizeGetacFrame();
    } else if (state.clock) { clearInterval(state.clock); state.clock = null; }
  }

  function tick() {
    var n = new Date();
    var el = document.getElementById("mdt-clock");
    if (el) {
      el.textContent = String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0");
    }
    var face = host.querySelector(".mdt-wid .face");
    if (face) {
      face.style.setProperty("--h", ((n.getHours() % 12) + n.getMinutes() / 60) * 30 + "deg");
      face.style.setProperty("--m", n.getMinutes() * 6 + "deg");
    }
    var hm = host.querySelector(".mdt-wid .hm");
    if (hm) hm.textContent = String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0");
  }

  function empty(msg) { return '<div class="mdt-empty">' + esc(msg) + "</div>"; }
  function rows(list, fn) {
    if (!list || !list.length) return empty("Aucun résultat");
    return '<div style="display:flex;flex-direction:column;gap:6px">' + list.map(fn).join("") + "</div>";
  }
  function kv(l, v) {
    return '<div class="item"><label>' + esc(l) + "</label><span>" + esc(v == null || v === "" ? "—" : v) + "</span></div>";
  }

  /* ========== HOME ========== */
  function renderLauncher() {
    var n = new Date();
    var days = ["DIMANCHE", "LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI"];
    var months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    var job = (state.data && state.data.jobLabel) || "Police";
    var grade = (state.data && state.data.playerGrade) || "";
    var onDuty = state.officers ? state.officers.length : "—";
    body.innerHTML =
      '<div class="mdt-home">' +
        '<div class="mdt-home-top">' +
          '<div class="mdt-wid clock"><div class="face"></div></div>' +
          '<div class="mdt-wid"><div class="dow">' + days[n.getDay()] + '</div><div class="day">' + n.getDate() + '</div><div class="hm">' + String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0") + '</div><div class="sub">' + months[n.getMonth()] + " · " + esc(job) + "</div></div>" +
          '<div class="mdt-wid"><div class="title">SERVICE</div><div class="stat">' + esc(String(onDuty)) + '</div><div class="muted">Agents en ligne</div><div class="sub">' + esc(grade) + "</div></div>" +
        "</div>" +
        '<div class="mdt-apps">' +
          appBtn("mdt", "MDT Police", "data-open-mdt") +
          appBtn("maps", "Plans", 'data-open-app="maps"') +
          appBtn("notes", "Notes", 'data-open-app="notes"') +
          appBtn("calendar", "Calendrier", 'data-open-app="calendar"') +
          appBtn("weather", "Météo", 'data-open-app="weather"') +
          appBtn("clock", "Horloge", 'data-open-app="clock"') +
          appBtn("settings", "Réglages", "data-open-settings") +
        "</div>" +
        '<div class="mdt-pages"><i class="on"></i></div>' +
        '<div class="mdt-dock">' +
          appBtn("mdt", "MDT", "data-open-mdt") +
          appBtn("maps", "Plans", 'data-open-app="maps"') +
          appBtn("clock", "Horloge", 'data-open-app="clock"') +
          appBtn("settings", "Régl.", "data-open-settings") +
        "</div>" +
      "</div>";
    tick();
  }
  function appBtn(iconKey, label, attrs) {
    return '<button type="button" class="mdt-app" ' + attrs + '><div class="ic"><img src="' + (ICONS[iconKey] || ICONS.settings) + '" alt=""/></div><div class="lb">' + esc(label) + "</div></button>";
  }

  function appShell(title, content) {
    return '<div class="mdt-mini"><div class="mdt-mini-top"><button type="button" class="mdt-btn ghost sm" data-to-launcher>‹ Accueil</button><h1>' + esc(title) + '</h1></div><div class="mdt-mini-body">' + content + "</div></div>";
  }

  function pageNotesApp() {
    var notes = filteredNotes();
    var all = loadNotes();
    if (state.noteSelectedId && !getNoteById(state.noteSelectedId)) state.noteSelectedId = null;
    if (!state.noteSelectedId && notes.length) state.noteSelectedId = notes[0].id;
    var sel = state.noteSelectedId ? getNoteById(state.noteSelectedId) : null;
    var color = noteColorMeta(sel && sel.color);

    var listHtml = notes.length ? notes.map(function (n) {
      var on = String(n.id) === String(state.noteSelectedId);
      var cm = noteColorMeta(n.color);
      return '<button type="button" class="mdt-note-item' + (on ? " on" : "") + (n.pinned ? " is-pinned" : "") + '" data-note-open="' + esc(n.id) + '">' +
        '<i class="mdt-note-dot" style="background:' + cm.bg + '"></i>' +
        '<div class="grow">' +
          '<div class="t">' + (n.pinned ? "📌 " : "") + esc(n.title || "Note") + "</div>" +
          '<div class="s">' + esc(n.updated || n.at || "") + " · " + esc(notePreview(n.text)) + "</div>" +
        "</div>" +
      "</button>";
    }).join("") : '<div class="mdt-note-empty-list">Aucune note' + (state.notesQuery ? " pour cette recherche" : "") + "</div>";

    var editor = sel
      ? '<div class="mdt-note-editor" style="--note-accent:' + color.bg + ';--note-soft:' + color.soft + '">' +
          '<div class="mdt-note-toolbar">' +
            '<div class="mdt-note-colors">' + NOTE_COLORS.map(function (c) {
              return '<button type="button" class="mdt-note-swatch' + (sel.color === c.id ? " on" : "") + '" data-note-color="' + c.id + '" title="' + esc(c.label) + '" style="background:' + c.bg + '"></button>';
            }).join("") + "</div>" +
            '<div class="mdt-note-actions">' +
              '<button type="button" class="mdt-btn ghost sm" data-note-pin="' + esc(sel.id) + '">' + (sel.pinned ? "Désépingler" : "Épingler") + "</button>" +
              '<button type="button" class="mdt-btn ghost sm danger" data-note-del="' + esc(sel.id) + '">Supprimer</button>' +
            "</div>" +
          "</div>" +
          '<input class="mdt-note-title" id="note-title" maxlength="80" placeholder="Titre" value="' + esc(sel.title || "") + '"/>' +
          '<div class="mdt-note-meta">Modifiée · ' + esc(sel.updated || sel.at || "—") + " · créée " + esc(sel.at || "—") + "</div>" +
          '<textarea class="mdt-note-body" id="note-body" placeholder="Écrire une note…">' + esc(sel.text || "") + "</textarea>" +
        "</div>"
      : '<div class="mdt-note-empty">' +
          '<div class="mdt-note-empty-ico">🗒️</div>' +
          "<h3>Aucune note sélectionnée</h3>" +
          "<p>Créez une note pour garder un briefing, un signalement ou un mémo de patrouille.</p>" +
          '<button type="button" class="mdt-btn" data-note-new>Nouvelle note</button>' +
        "</div>";

    return '<div class="mdt-notes-app">' +
      '<div class="mdt-notes-side">' +
        '<div class="mdt-notes-side-top">' +
          '<button type="button" class="mdt-btn ghost sm" data-to-launcher>‹ Accueil</button>' +
          "<h1>Notes</h1>" +
          '<button type="button" class="mdt-btn sm" data-note-new title="Nouvelle note">＋</button>' +
        "</div>" +
        '<div class="mdt-notes-search"><input class="mdt-search" id="q-notes" placeholder="Rechercher" value="' + esc(state.notesQuery || "") + '"/></div>' +
        '<div class="mdt-notes-stats">' + all.length + " note" + (all.length > 1 ? "s" : "") +
          (all.filter(function (n) { return n.pinned; }).length ? " · " + all.filter(function (n) { return n.pinned; }).length + " épinglée(s)" : "") +
        "</div>" +
        '<div class="mdt-notes-list">' + listHtml + "</div>" +
      "</div>" +
      '<div class="mdt-notes-main">' + editor + "</div>" +
    "</div>";
  }

  function bindNotesApp() {
    var titleEl = document.getElementById("note-title");
    var bodyEl = document.getElementById("note-body");
    var saveTimer = null;
    function persistCurrent(partial) {
      if (!state.noteSelectedId) return;
      var cur = getNoteById(state.noteSelectedId);
      if (!cur) return;
      if (partial && partial.title != null) cur.title = partial.title;
      if (partial && partial.text != null) cur.text = partial.text;
      if (partial && partial.color != null) cur.color = partial.color;
      if (partial && partial.pinned != null) cur.pinned = !!partial.pinned;
      cur.updated = nowStamp();
      if (!String(cur.title || "").trim()) {
        var first = String(cur.text || "").trim().split(/\n/)[0] || "";
        cur.title = first.slice(0, 48) || "Nouvelle note";
      }
      upsertNote(cur);
    }
    function scheduleSave() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        persistCurrent({
          title: titleEl ? titleEl.value : undefined,
          text: bodyEl ? bodyEl.value : undefined,
        });
        var item = document.querySelector('.mdt-note-item.on .t');
        var sub = document.querySelector('.mdt-note-item.on .s');
        var cur = getNoteById(state.noteSelectedId);
        if (item && cur) item.textContent = (cur.pinned ? "📌 " : "") + (cur.title || "Note");
        if (sub && cur) sub.textContent = (cur.updated || "") + " · " + notePreview(cur.text);
        var meta = document.querySelector(".mdt-note-meta");
        if (meta && cur) meta.textContent = "Modifiée · " + (cur.updated || "—") + " · créée " + (cur.at || "—");
      }, 280);
    }
    if (titleEl) titleEl.addEventListener("input", scheduleSave);
    if (bodyEl) bodyEl.addEventListener("input", scheduleSave);
    if (bodyEl && !titleEl) bodyEl.focus();
    else if (bodyEl && titleEl && !(titleEl.value || "").trim()) titleEl.focus();
  }

  function createBlankNote() {
    var n = {
      id: noteId(),
      title: "Nouvelle note",
      text: "",
      at: nowStamp(),
      updated: nowStamp(),
      pinned: false,
      color: "yellow",
    };
    upsertNote(n);
    state.noteSelectedId = n.id;
    state.notesQuery = "";
    renderApp();
  }

  function calKey(y, m, d) {
    return y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }
  function loadCalEvents() {
    try {
      var raw = JSON.parse(localStorage.getItem(LS_CAL) || "null");
      if (raw && typeof raw === "object") return raw;
    } catch (_) {}
    var seed = {};
    var n = new Date();
    var k = calKey(n.getFullYear(), n.getMonth(), n.getDate());
    seed[k] = [
      { id: "e1", time: "08:00", title: "Prise de service", place: "Commissariat" },
      { id: "e2", time: "18:00", title: "Briefing service", place: "Salle briefing" },
    ];
    var tmr = new Date(n.getTime() + 86400000);
    seed[calKey(tmr.getFullYear(), tmr.getMonth(), tmr.getDate())] = [
      { id: "e3", time: "10:00", title: "Contrôle routier", place: "Del Perro" },
    ];
    try { localStorage.setItem(LS_CAL, JSON.stringify(seed)); } catch (_) {}
    return seed;
  }
  function saveCalEvents(map) {
    try { localStorage.setItem(LS_CAL, JSON.stringify(map || {})); } catch (_) {}
  }
  function eventsForDay(y, m, d) {
    var map = loadCalEvents();
    return map[calKey(y, m, d)] || [];
  }
  function pageCalendarApp() {
    var y = state.calYear, m = state.calMonth;
    var today = new Date();
    if (!state.calSelected) {
      state.calSelected = calKey(today.getFullYear(), today.getMonth(), today.getDate());
    }
    var months = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
    var dow = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
    var first = new Date(y, m, 1);
    var startPad = (first.getDay() + 6) % 7;
    var daysIn = new Date(y, m + 1, 0).getDate();
    var cells = "";
    for (var i = 0; i < startPad; i++) cells += '<div class="mdt-cal-day is-empty"></div>';
    for (var d = 1; d <= daysIn; d++) {
      var key = calKey(y, m, d);
      var isToday = y === today.getFullYear() && m === today.getMonth() && d === today.getDate();
      var isSel = state.calSelected === key;
      var has = eventsForDay(y, m, d).length > 0;
      cells += '<button type="button" class="mdt-cal-day' + (isToday ? " is-today" : "") + (isSel ? " on" : "") + (has ? " has" : "") + '" data-cal-day="' + d + '">' +
        "<span>" + d + "</span>" + (has ? '<i></i>' : "") + "</button>";
    }
    var parts = String(state.calSelected || "").split("-");
    var sy = Number(parts[0]) || y, sm = Number(parts[1]) - 1, sd = Number(parts[2]) || 1;
    var dayEvents = eventsForDay(sy, sm, sd);
    var dayLabel = sd + " " + (months[sm] || "") + " " + sy;
    return '<div class="mdt-cal-app">' +
      '<div class="mdt-cal-top"><button type="button" class="mdt-btn ghost sm" data-to-launcher>‹ Accueil</button><h1>Calendrier</h1>' +
        '<button type="button" class="mdt-btn sm" data-cal-add>+ Événement</button></div>' +
      '<div class="mdt-cal-layout">' +
        '<div class="mdt-cal-panel">' +
          '<div class="mdt-cal-nav">' +
            '<button type="button" class="mdt-btn ghost sm" data-cal-nav="-1">‹</button>' +
            "<strong>" + months[m] + " " + y + "</strong>" +
            '<button type="button" class="mdt-btn ghost sm" data-cal-nav="1">›</button>' +
            '<button type="button" class="mdt-btn ghost sm" data-cal-today>Aujourd\'hui</button>' +
          "</div>" +
          '<div class="mdt-cal-head">' + dow.map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</div>" +
          '<div class="mdt-cal-grid">' + cells + "</div>" +
        "</div>" +
        '<div class="mdt-cal-agenda">' +
          '<div class="mdt-cal-agenda-title">' + esc(dayLabel) + "</div>" +
          (dayEvents.length
            ? dayEvents.map(function (ev) {
              return '<div class="mdt-cal-event">' +
                '<div class="time">' + esc(ev.time || "—") + "</div>" +
                '<div class="grow"><b>' + esc(ev.title || "Événement") + "</b><s>" + esc(ev.place || "") + "</s></div>" +
                '<button type="button" class="mdt-btn ghost sm danger" data-cal-del="' + esc(ev.id) + '">Suppr.</button>' +
              "</div>";
            }).join("")
            : '<div class="mdt-cal-empty">Aucun événement ce jour</div>') +
        "</div>" +
      "</div>" +
    "</div>";
  }

  function loadAlarms() {
    try {
      var a = JSON.parse(localStorage.getItem(LS_ALARMS) || "[]");
      if (Array.isArray(a) && a.length) return a;
    } catch (_) {}
    var def = [
      { id: "a1", time: "07:30", label: "Réveil service", on: true },
      { id: "a2", time: "17:45", label: "Fin de vacation", on: false },
    ];
    try { localStorage.setItem(LS_ALARMS, JSON.stringify(def)); } catch (_) {}
    return def;
  }
  function saveAlarms(list) {
    try { localStorage.setItem(LS_ALARMS, JSON.stringify(list || [])); } catch (_) {}
  }
  function fmtMs(ms) {
    ms = Math.max(0, Math.floor(ms));
    var h = Math.floor(ms / 3600000);
    var m = Math.floor((ms % 3600000) / 60000);
    var s = Math.floor((ms % 60000) / 1000);
    var cs = Math.floor((ms % 1000) / 10);
    if (h > 0) return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0") + "." + String(cs).padStart(2, "0");
  }
  function swNow() {
    var sw = state._sw;
    return sw.elapsed + (sw.running ? (Date.now() - sw.startedAt) : 0);
  }
  function timerLeft() {
    var t = state._timer;
    if (t.running) return Math.max(0, t.endsAt - Date.now());
    return t.leftMs;
  }
  function stopClockTicks() {
    if (state._sw && state._sw.tick) { clearInterval(state._sw.tick); state._sw.tick = null; }
    if (state._timer && state._timer.tick) { clearInterval(state._timer.tick); state._timer.tick = null; }
  }
  function ensureClockTicks() {
    stopClockTicks();
    if (state.mode !== "app" || state.app !== "clock") return;
    if (state._sw.running) {
      state._sw.tick = setInterval(function () {
        var el = document.getElementById("sw-display");
        if (el) el.textContent = fmtMs(swNow());
      }, 50);
    }
    if (state._timer.running) {
      state._timer.tick = setInterval(function () {
        var left = timerLeft();
        var el = document.getElementById("timer-display");
        if (el) el.textContent = fmtMs(left);
        var ring = document.querySelector(".mdt-timer-ring");
        if (ring && state._timer.totalMs) {
          var pct = Math.max(0, Math.min(1, left / state._timer.totalMs));
          ring.style.setProperty("--p", String(pct));
        }
        if (left <= 0) {
          state._timer.running = false;
          state._timer.leftMs = 0;
          stopClockTicks();
          var done = document.getElementById("timer-done");
          if (done) done.classList.add("on");
        }
      }, 100);
    }
  }
  function pageWeatherApp() {
    var hourly = [
      { h: "Maintenant", t: 24, ico: "☀️" },
      { h: "15", t: 25, ico: "☀️" },
      { h: "16", t: 25, ico: "🌤" },
      { h: "17", t: 23, ico: "🌤" },
      { h: "18", t: 21, ico: "🌥" },
      { h: "19", t: 20, ico: "🌙" },
      { h: "20", t: 19, ico: "🌙" },
      { h: "21", t: 18, ico: "🌙" },
    ];
    var daily = [
      { d: "Aujourd'hui", ico: "☀️", hi: 26, lo: 17 },
      { d: "Lun", ico: "🌤", hi: 25, lo: 16 },
      { d: "Mar", ico: "🌥", hi: 23, lo: 15 },
      { d: "Mer", ico: "🌧", hi: 21, lo: 14 },
      { d: "Jeu", ico: "🌤", hi: 24, lo: 15 },
      { d: "Ven", ico: "☀️", hi: 27, lo: 17 },
      { d: "Sam", ico: "☀️", hi: 28, lo: 18 },
    ];
    return '<div class="mdt-weather-app">' +
      '<div class="mdt-weather-top"><button type="button" class="mdt-btn ghost sm" data-to-launcher>‹ Accueil</button></div>' +
      '<div class="mdt-weather-hero">' +
        "<div class=\"city\">Los Santos</div>" +
        '<div class="temp">24°</div>' +
        '<div class="cond">Ensoleillé</div>' +
        '<div class="hl">Max. 26° · Min. 17°</div>' +
      "</div>" +
      '<div class="mdt-weather-card">' +
        '<div class="label">Prévisions horaires</div>' +
        '<div class="mdt-weather-hourly">' + hourly.map(function (x) {
          return '<div class="h"><b>' + esc(x.h) + "</b><span>" + x.ico + "</span><em>" + x.t + "°</em></div>";
        }).join("") + "</div>" +
      "</div>" +
      '<div class="mdt-weather-card">' +
        '<div class="label">Prévisions sur 7 jours</div>' +
        daily.map(function (x) {
          return '<div class="mdt-weather-day"><span class="d">' + esc(x.d) + '</span><span class="i">' + x.ico + '</span>' +
            '<span class="bar"><i style="width:' + Math.max(20, (x.hi - 10) * 4) + '%"></i></span>' +
            '<span class="lo">' + x.lo + '°</span><span class="hi">' + x.hi + "°</span></div>";
        }).join("") +
      "</div>" +
      '<div class="mdt-weather-grid">' +
        '<div class="mdt-weather-tile"><s>Vent</s><b>12 km/h</b><em>Nord-Ouest</em></div>' +
        '<div class="mdt-weather-tile"><s>Humidité</s><b>48%</b><em>Ressenti 24°</em></div>' +
        '<div class="mdt-weather-tile"><s>UV</s><b>Élevé</b><em>Indice 7</em></div>' +
        '<div class="mdt-weather-tile"><s>Visibilité</s><b>16 km</b><em>Clair</em></div>' +
      "</div>" +
    "</div>";
  }
  function pageClockApp() {
    var tab = state.clockTab || "world";
    var tabs = [
      { id: "world", label: "Horloge" },
      { id: "alarm", label: "Alarme" },
      { id: "stopwatch", label: "Chrono" },
      { id: "timer", label: "Minuteur" },
    ];
    var now = new Date();
    var bodyHtml = "";
    if (tab === "world") {
      var cities = [
        { name: "Los Santos", sub: "Aujourd'hui", off: 0 },
        { name: "Sandy Shores", sub: "Aujourd'hui", off: 0 },
        { name: "Liberty City", sub: "+3 h", off: 3 },
        { name: "Paris", sub: "UTC+1", off: 1 },
        { name: "Tokyo", sub: "+9 h", off: 9 },
      ];
      bodyHtml = '<div class="mdt-clock-world">' + cities.map(function (c) {
        var h = (now.getHours() + c.off + 24) % 24;
        var am = h >= 12 ? "PM" : "AM";
        var h12 = h % 12; if (!h12) h12 = 12;
        return '<div class="mdt-clock-city"><div class="meta"><b>' + esc(c.name) + "</b><s>" + esc(c.sub) + "</s></div>" +
          '<div class="time">' + h12 + ":" + String(now.getMinutes()).padStart(2, "0") + " <small>" + am + "</small></div></div>";
      }).join("") + "</div>";
    } else if (tab === "alarm") {
      var alarms = loadAlarms();
      bodyHtml = '<div class="mdt-clock-alarms">' +
        (alarms.map(function (a) {
          return '<div class="mdt-clock-alarm">' +
            '<div class="grow"><div class="t">' + esc(a.time) + '</div><div class="s">' + esc(a.label || "Alarme") + "</div></div>" +
            '<button type="button" class="mdt-switch' + (a.on ? " on" : "") + '" data-alarm-toggle="' + esc(a.id) + '"><i></i></button>' +
          "</div>";
        }).join("") || '<div class="mdt-cal-empty">Aucune alarme</div>') +
        '<button type="button" class="mdt-btn" data-alarm-add style="margin-top:12px">＋ Nouvelle alarme</button>' +
      "</div>";
    } else if (tab === "stopwatch") {
      var laps = state._sw.laps || [];
      bodyHtml = '<div class="mdt-clock-sw">' +
        '<div class="mdt-sw-display" id="sw-display">' + fmtMs(swNow()) + "</div>" +
        '<div class="mdt-sw-actions">' +
          '<button type="button" class="mdt-sw-btn ghost" data-sw="lap">' + (state._sw.running ? "Tour" : "Reset") + "</button>" +
          '<button type="button" class="mdt-sw-btn ' + (state._sw.running ? "stop" : "go") + '" data-sw="toggle">' + (state._sw.running ? "Stop" : "Start") + "</button>" +
        "</div>" +
        '<div class="mdt-sw-laps">' + laps.map(function (l, i) {
          return '<div class="lap"><span>Tour ' + (laps.length - i) + "</span><b>" + fmtMs(l) + "</b></div>";
        }).join("") + "</div>" +
      "</div>";
    } else {
      var left = timerLeft();
      var pct = state._timer.totalMs ? Math.max(0, Math.min(1, left / state._timer.totalMs)) : 0;
      bodyHtml = '<div class="mdt-clock-timer">' +
        '<div class="mdt-timer-ring" id="timer-done" style="--p:' + pct + '">' +
          '<div class="mdt-timer-display" id="timer-display">' + fmtMs(left) + "</div>" +
        "</div>" +
        '<div class="mdt-timer-presets">' +
          [1, 3, 5, 10, 15, 30].map(function (m) {
            return '<button type="button" class="mdt-chip' + (!state._timer.running && state._timer.totalMs === m * 60000 ? " on" : "") + '" data-timer-set="' + m + '">' + m + " min</button>";
          }).join("") +
        "</div>" +
        '<div class="mdt-sw-actions">' +
          '<button type="button" class="mdt-sw-btn ghost" data-timer="reset">Reset</button>' +
          '<button type="button" class="mdt-sw-btn ' + (state._timer.running ? "stop" : "go") + '" data-timer="toggle">' + (state._timer.running ? "Pause" : "Start") + "</button>" +
        "</div>" +
      "</div>";
    }
    return '<div class="mdt-clock-app">' +
      '<div class="mdt-clock-top"><button type="button" class="mdt-btn ghost sm" data-to-launcher>‹ Accueil</button><h1>Horloge</h1></div>' +
      '<div class="mdt-clock-body">' + bodyHtml + "</div>" +
      '<div class="mdt-clock-tabs">' + tabs.map(function (t) {
        return '<button type="button" class="mdt-clock-tab' + (tab === t.id ? " on" : "") + '" data-clock-tab="' + t.id + '">' + t.label + "</button>";
      }).join("") + "</div>" +
    "</div>";
  }

  function renderApp() {
    var id = state.app;
    if (id === "maps") {
      body.innerHTML = pagePlansApp();
      loadMapCompanies().then(function () {
        if (state.mode === "app" && state.app === "maps") {
          mountPlansMap();
          refreshPlansCompanyList();
        }
      });
      setTimeout(function () {
        if (state.mode === "app" && state.app === "maps") mountPlansMap();
      }, 40);
      return;
    }
    if (id === "notes") {
      body.innerHTML = pageNotesApp();
      bindNotesApp();
      return;
    }
    if (id === "calendar") {
      body.innerHTML = pageCalendarApp();
      return;
    }
    if (id === "weather") {
      body.innerHTML = pageWeatherApp();
      return;
    }
    if (id === "clock") {
      body.innerHTML = pageClockApp();
      ensureClockTicks();
      return;
    }
    if (id === "messages" || id === "photos" || id === "camera" || id === "safari" || id === "files") {
      state.app = null;
      state.mode = "launcher";
      renderLauncher();
      return;
    }
    stopClockTicks();
    state.mode = "launcher";
    renderLauncher();
  }

  /* ========== SETTINGS ========== */
  function renderSettings() {
    var tabs = [
      { id: "wallpaper", label: "Fond d'écran", ico: "🖼", color: "#bf5af2" },
      { id: "general", label: "Général", ico: "⚙", color: "#8e8e93" },
      { id: "display", label: "Affichage", ico: "☀", color: "#ff9f0a" },
      { id: "sound", label: "Sons", ico: "🔊", color: "#ff2d55" },
      { id: "notif", label: "Notifications", ico: "🔔", color: "#ff453a" },
      { id: "wifi", label: "Wi‑Fi", ico: "📶", color: "#0a84ff" },
      { id: "battery", label: "Batterie", ico: "🔋", color: "#30d158" },
      { id: "privacy", label: "Confidentialité", ico: "🔒", color: "#64d2ff" },
      { id: "access", label: "Accessibilité", ico: "♿", color: "#007aff" },
      { id: "about", label: "Informations", ico: "ℹ", color: "#64d2ff" },
    ];
    body.innerHTML =
      '<div class="mdt-ios"><div class="mdt-ios-side"><h2>Réglages</h2>' +
        tabs.map(function (t) {
          return '<button type="button" class="mdt-ios-nav' + (state.settingsTab === t.id ? " on" : "") + '" data-set-tab="' + t.id + '"><span class="ico" style="background:' + t.color + '">' + t.ico + "</span>" + esc(t.label) + "</button>";
        }).join("") +
        '<div style="margin-top:auto;padding:8px"><button class="mdt-btn ghost sm" data-to-launcher style="width:100%">Accueil</button></div>' +
      '</div><div class="mdt-ios-main">' + settingsMain() + "</div></div>";
    bindSettingsControls();
  }
  function toggleRow(label, on, attr) {
    return '<div class="mdt-ios-row" ' + attr + '><div class="meta"><b>' + esc(label) + '</b></div><span class="mdt-switch' + (on ? " on" : "") + '"><i></i></span></div>';
  }
  function settingsMain() {
    if (state.settingsTab === "wallpaper") {
      return "<h1>Fond d'écran</h1><p class='lead'>Presets ou image depuis une URL.</p>" +
        '<div class="mdt-ios-group" style="margin-bottom:16px;padding:14px">' +
          '<label style="display:block;font-size:12px;color:var(--muted);margin-bottom:8px">URL de l\'image</label>' +
          '<div style="display:flex;gap:8px">' +
            '<input id="wall-url" class="mdt-url-input" placeholder="https://exemple.com/image.jpg" value="' + esc(state.wallUrl) + '"/>' +
            '<button type="button" class="mdt-btn sm" id="btn-wall-url">Appliquer</button>' +
          "</div>" +
          (state.wallUrl ? '<button type="button" class="mdt-btn ghost sm" id="btn-wall-clear" style="margin-top:10px">Retirer l\'URL</button>' : "") +
        "</div>" +
        '<div class="mdt-walls">' + WALLS.map(function (w) {
          return '<button type="button" class="mdt-wall' + (state.wallId === w.id ? " on" : "") + '" data-wall="' + w.id + '" style="background:' + w.css + '"><span>' + esc(w.label) + "</span></button>";
        }).join("") +
        (state.wallUrl ? '<button type="button" class="mdt-wall' + (state.wallId === "custom" ? " on" : "") + '" data-wall="custom" style="background:url(\'' + esc(state.wallUrl) + '\') center/cover"><span>URL</span></button>' : "") +
        "</div>";
    }
    if (state.settingsTab === "general") {
      return "<h1>Général</h1><p class='lead'>Appareil et verrouillage.</p>" +
        '<div class="mdt-ios-group">' +
          '<div class="mdt-ios-row" id="btn-rename"><div class="meta"><b>Nom</b><s>' + esc(deviceName()) + '</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Langue</b><s>Français</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Région</b><s>France</s></div></div>' +
          '<div class="mdt-ios-row" id="btn-autolock"><div class="meta"><b>Verrouillage auto</b><s>' + esc(state.autoLock) + '</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Date & heure</b><s>Automatique</s></div></div>' +
        "</div>" +
        '<div class="mdt-ios-group">' +
          '<div class="mdt-ios-row"><div class="meta"><b>Transfert ou réinitialiser</b><s>Effacer contenu et réglages</s></div><span class="chev">›</span></div>' +
        "</div>";
    }
    if (state.settingsTab === "display") {
      return "<h1>Affichage et luminosité</h1><p class='lead'>Apparence de la tablette.</p>" +
        '<div class="mdt-ios-group" style="padding:14px">' +
          '<label style="font-size:12px;color:var(--muted)">Luminosité · ' + state.brightness + '%</label>' +
          '<input type="range" min="35" max="100" id="set-bright" value="' + state.brightness + '" class="mdt-range"/>' +
          '<label style="font-size:12px;color:var(--muted);margin-top:12px;display:block">Taille du texte · ' + state.textSize + '%</label>' +
          '<input type="range" min="85" max="130" id="set-text" value="' + state.textSize + '" class="mdt-range"/>' +
        "</div>" +
        '<div class="mdt-ios-group">' +
          toggleRow("Mode sombre", state.darkMode, 'data-toggle-pref="darkMode"') +
          '<div class="mdt-ios-row"><div class="meta"><b>True Tone</b><s>Activé</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Night Shift</b><s>Programmé 22:00–07:00</s></div></div>' +
        "</div>";
    }
    if (state.settingsTab === "sound") {
      return "<h1>Sons et haptique</h1>" +
        '<div class="mdt-ios-group" style="padding:14px">' +
          '<label style="font-size:12px;color:var(--muted)">Volume des sonneries · ' + state.sound + '%</label>' +
          '<input type="range" min="0" max="100" id="set-sound" value="' + state.sound + '" class="mdt-range"/>' +
        "</div>" +
        '<div class="mdt-ios-group">' +
          '<div class="mdt-ios-row"><div class="meta"><b>Sonnerie</b><s>Radar</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Alertes texte</b><s>Note</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Retour haptique</b><s>Activé</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Mode silencieux</b><s>' + (state.sound === 0 ? "Oui" : "Non") + '</s></div></div>' +
        "</div>";
    }
    if (state.settingsTab === "notif") {
      return "<h1>Notifications</h1>" +
        '<div class="mdt-ios-group">' +
          toggleRow("Autoriser les notifications", state.notif, 'data-toggle-pref="notif"') +
          '<div class="mdt-ios-row"><div class="meta"><b>MDT Police</b><s>Alertes, avis, dispatch</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Messages</b><s>Bannières</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Calendrier</b><s>Alertes</s></div><span class="chev">›</span></div>' +
        "</div>";
    }
    if (state.settingsTab === "wifi") {
      return "<h1>Wi‑Fi</h1><p class='lead'>Réseau départemental.</p>" +
        '<div class="mdt-ios-group">' +
          '<div class="mdt-ios-row"><div class="meta"><b>Wi‑Fi</b><s>Activé</s></div><span class="mdt-switch on"><i></i></span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Réseau</b><s>LSPD-SECURE</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Adresse IP</b><s>10.0.0.42</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>DNS</b><s>10.0.0.1</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Demander à rejoindre</b><s>Notifier</s></div></div>' +
        "</div>" +
        '<div class="mdt-ios-group"><div class="mdt-ios-row"><div class="meta"><b>RÉSEAUX</b><s>LSPD-GUEST · LSPD-SECURE</s></div></div></div>';
    }
    if (state.settingsTab === "battery") {
      return "<h1>Batterie</h1>" +
        '<div class="mdt-ios-group">' +
          '<div class="mdt-ios-row"><div class="meta"><b>Niveau</b><s>100%</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Mode économie</b><s>Désactivé</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Santé de la batterie</b><s>100% · Normale</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Recharge optimisée</b><s>Activée</s></div></div>' +
        "</div>";
    }
    if (state.settingsTab === "privacy") {
      return "<h1>Confidentialité et sécurité</h1>" +
        '<div class="mdt-ios-group">' +
          '<div class="mdt-ios-row"><div class="meta"><b>Localisation</b><s>Pendant l\'utilisation</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Caméra</b><s>MDT, Caméra</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Micro</b><s>Messages</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Suivi</b><s>Demander à l\'app</s></div><span class="chev">›</span></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Verrouillage MDT</b><s>Badge agent requis</s></div></div>' +
        "</div>";
    }
    if (state.settingsTab === "access") {
      return "<h1>Accessibilité</h1>" +
        '<div class="mdt-ios-group">' +
          toggleRow("Réduire les mouvements", state.reduceMotion, 'data-toggle-pref="reduceMotion"') +
          '<div class="mdt-ios-row"><div class="meta"><b>Contraste augmenté</b><s>Désactivé</s></div></div>' +
          '<div class="mdt-ios-row"><div class="meta"><b>Affichage</b><s>Taille texte dans Affichage</s></div><span class="chev">›</span></div>' +
        "</div>";
    }
    var d = state.data || {};
    return "<h1>Informations</h1>" +
      '<div class="mdt-ios-group">' +
        '<div class="mdt-ios-row"><div class="meta"><b>Nom</b><s>' + esc(deviceName()) + '</s></div></div>' +
        '<div class="mdt-ios-row"><div class="meta"><b>Modèle</b><s>iPad Pro 13″ MDT</s></div></div>' +
        '<div class="mdt-ios-row"><div class="meta"><b>Version</b><s>iPadOS MDT 18.1</s></div></div>' +
        '<div class="mdt-ios-row"><div class="meta"><b>Numéro de série</b><s>LSPD-' + esc(String((d.playerName || "IPAD").replace(/\s+/g, "").slice(0, 8).toUpperCase() || "0000")) + '</s></div></div>' +
        '<div class="mdt-ios-row"><div class="meta"><b>Agent</b><s>' + esc(d.playerName || "—") + '</s></div></div>' +
        '<div class="mdt-ios-row"><div class="meta"><b>Grade</b><s>' + esc(d.playerGrade || "—") + '</s></div></div>' +
        '<div class="mdt-ios-row"><div class="meta"><b>Service</b><s>' + esc(d.jobLabel || d.job || "—") + '</s></div></div>' +
      "</div>";
  }
  function bindSettingsControls() {
    var bright = document.getElementById("set-bright");
    if (bright) bright.oninput = function () {
      state.brightness = Number(bright.value) || 100;
      lsSet(LS_BRIGHT, String(state.brightness));
      applyWallpaper();
    };
    var text = document.getElementById("set-text");
    if (text) text.oninput = function () {
      state.textSize = Number(text.value) || 100;
      lsSet(LS_TEXT, String(state.textSize));
      applyWallpaper();
    };
    var sound = document.getElementById("set-sound");
    if (sound) sound.oninput = function () {
      state.sound = Number(sound.value) || 0;
      lsSet(LS_SOUND, String(state.sound));
    };
    var wallBtn = document.getElementById("btn-wall-url");
    if (wallBtn) wallBtn.onclick = function () {
      var inp = document.getElementById("wall-url");
      var url = (inp && inp.value.trim()) || "";
      if (!url) return;
      if (!/^https?:\/\//i.test(url) && !/^nui:\/\//i.test(url) && !/^data:image\//i.test(url)) {
        url = "https://" + url;
      }
      state.wallUrl = url;
      state.wallId = "custom";
      saveWallUrl(url);
      saveWallId("custom");
      applyWallpaper();
      render();
    };
    var clear = document.getElementById("btn-wall-clear");
    if (clear) clear.onclick = function () {
      state.wallUrl = "";
      saveWallUrl("");
      if (state.wallId === "custom") { state.wallId = "midnight"; saveWallId("midnight"); }
      applyWallpaper();
      render();
    };
  }

  /* ========== MDT ========== */
  function hasPerm(key) {
    var p = (state.data && state.data.permissions) || {};
    return p[key] === true;
  }
  function canEditMdtPerms() {
    return !!(state.data && state.data.isBoss) || hasPerm("manage_mdt_permissions");
  }
  function canManagePatrols() {
    if (state.canManagePatrols === true) return true;
    if (state.data && state.data.canManagePatrols === true) return true;
    return hasPerm("manage_patrols");
  }
  function applyUnitsPayload(d) {
    if (!d) return;
    state.units = d.units || state.units;
    state.myUnitId = d.myUnitId;
    if (typeof d.isBoss === "boolean") state.unitsIsBoss = d.isBoss;
    if (typeof d.canManagePatrols === "boolean") state.canManagePatrols = d.canManagePatrols;
  }
  function sideHtml() {
    var d = state.data || {};
    var html = '<div class="mdt-side"><div class="mdt-side-brand">';
    if (d.logo) html += '<img src="' + esc(d.logo) + '" alt="" />';
    else html += '<div class="logo">MDT</div>';
    html += '<div><strong>' + esc(d.job === "cayomilice" ? "MDT Milice" : "MDT Police") + '</strong><span>' + esc(d.jobLabel || "") + "</span></div></div>";
    var last = null;
    NAV.forEach(function (n) {
      if (n.bossOnly && !canEditMdtPerms()) return;
      if (n.group && n.group !== last) { html += '<div class="mdt-nav-label">' + esc(n.group) + "</div>"; last = n.group; }
      html += '<button type="button" class="mdt-nav' + (state.page === n.id ? " active" : "") + '" data-page="' + n.id + '"><span>' + n.ico + "</span>" + esc(n.label) + "</button>";
    });
    html += '<div class="mdt-side-foot"><div class="av">';
    if (d.playerMugshot) html += '<img src="' + esc(d.playerMugshot) + '" alt="" />';
    else html += esc(initials(d.playerName));
    html += '</div><div class="meta"><b>' + esc(d.playerName || "") + '</b><s>' + esc(d.playerGrade || "") + '</s></div>' +
      '<button type="button" class="mdt-btn ghost sm" data-to-launcher>⌂</button></div></div>';
    return html;
  }
  function pageTitle() {
    var n = NAV.find(function (x) { return x.id === state.page; });
    return (n && n.label) || "MDT";
  }
  function topActions() {
    if (state.page === "citizens") return '<button class="mdt-btn ghost" id="btn-reload-cit">Actualiser</button><button class="mdt-btn" id="btn-search-cit">Rechercher</button>';
    if (state.page === "vehicles") return '<button class="mdt-btn ghost" id="btn-impound">Fourrière</button><button class="mdt-btn" id="btn-search-veh">Rechercher</button>';
    if (state.page === "wanted") return '<button class="mdt-btn ghost" id="btn-wanted-veh">+ Véhicule</button><button class="mdt-btn" id="btn-wanted-cit">+ Avis</button>';
    if (state.page === "warrants") return '<button class="mdt-btn" id="btn-new-form" data-form="warrant">+ Nouveau mandat</button>';
    if (state.page === "codepenal") {
      return (state.codePenal && state.codePenal.canEdit
        ? '<button class="mdt-btn" id="btn-codepenal-add">+ Infraction</button>'
        : '<span class="mdt-badge">Consultation</span>');
    }
    if (state.page === "casier") {
      return (state.selected
        ? '<button class="mdt-btn ghost" data-clear-sel>Changer de citoyen</button><button class="mdt-btn" id="btn-new-form" data-form="criminal_record">+ Nouvelle inscription</button>'
        : "");
    }
    if (state.page === "intervention") {
      return (state.selected
        ? '<button class="mdt-btn ghost" data-clear-sel>Changer de citoyen</button><button class="mdt-btn" id="btn-new-form" data-form="intervention_report">+ Nouveau rapport</button>'
        : "");
    }
    if (state.page === "arrest") {
      return (state.selected
        ? '<button class="mdt-btn ghost" data-clear-sel>Changer de citoyen</button><button class="mdt-btn" id="btn-new-form" data-form="arrest_report">+ Nouveau rapport</button>'
        : "");
    }
    if (state.page === "complaints") {
      return (state.selected
        ? '<button class="mdt-btn ghost" data-clear-sel>Changer de citoyen</button><button class="mdt-btn" id="btn-new-form" data-form="complaint">+ Nouvelle plainte</button>'
        : "");
    }
    if (state.page === "depositions") {
      return (state.selected
        ? '<button class="mdt-btn ghost" data-clear-sel>Changer de citoyen</button><button class="mdt-btn" id="btn-new-form" data-form="deposition">+ Nouvelle déposition</button>'
        : "");
    }
    if (RECORD_MAP[state.page]) return '<button class="mdt-btn" id="btn-new-form" data-form="' + RECORD_MAP[state.page].form + '">+ Nouveau document</button>';
    return "";
  }
  function renderMdt() {
    var mapFull = state.page === "alerts" || state.page === "bracelets";
    body.innerHTML = '<div class="mdt-shell' + (mapFull ? " mdt-shell-alerts" : "") + '">' + sideHtml() +
      '<div class="mdt-main">' +
        (mapFull ? "" : '<div class="mdt-main-top"><h1>' + esc(pageTitle()) + "</h1>" + topActions() + "</div>") +
        '<div class="mdt-main-content' + (mapFull ? " mdt-main-content-flush" : "") + '">' + pageHtml() + "</div></div></div>";
  }

  function pageHtml() {
    if (state.page === "citizens") return pageCitizens();
    if (state.page === "officers") return pageOfficers();
    if (state.page === "dispatch") return pageDispatch();
    if (state.page === "alerts") return pageAlerts();
    if (state.page === "vehicles") return pageVehicles();
    if (state.page === "wanted") return pageWanted();
    if (state.page === "warrants") return pageWarrants();
    if (state.page === "codepenal") return pageCodePenal();
    if (state.page === "bracelets") return pageBracelets();
    if (state.page === "permissions") return pagePermissions();
    if (state.page === "casier") return pageCasier();
    if (state.page === "intervention") return pageIntervention();
    if (state.page === "arrest") return pageArrest();
    if (state.page === "complaints") return pageComplaints();
    if (state.page === "depositions") return pageDepositions();
    if (RECORD_MAP[state.page]) return pageRecords();
    return empty("Section");
  }

  function sexLabel(v) {
    var s = String(v == null ? "" : v).toLowerCase();
    if (s === "m" || s === "male" || s === "h" || s === "homme") return "Homme";
    if (s === "f" || s === "female" || s === "femme") return "Femme";
    return v == null || v === "" ? "—" : v;
  }

  function pageCitizens() {
    var sel = state.selected;
    var list = sortAlpha(state.citizens || [], function (c) { return nameOf(c); });
    return '<div class="mdt-citizens">' +
      '<aside class="mdt-citizens-list">' +
        '<div class="mdt-citizens-list-head">' +
          '<div class="mdt-citizens-search">' +
            '<input class="mdt-search" id="q-cit" placeholder="Nom, prénom, téléphone…" value="' + esc(state.citizenQuery) + '"/>' +
          "</div>" +
          '<div class="mdt-citizens-list-meta"><span>' + list.length + " résultat" + (list.length > 1 ? "s" : "") + "</span></div>" +
        "</div>" +
        '<div class="mdt-citizens-scroll">' +
          (list.length ? list.map(function (c) {
            var id = c.identifier || "";
            var active = sel && sel.identifier === id;
            var photo = c.photo || c.mugshot || "";
            return '<button type="button" class="mdt-cit-row' + (active ? " on" : "") + '" data-pick="' + esc(id) + '">' +
              (photo
                ? '<img class="mdt-cit-av" src="' + esc(photo) + '" alt=""/>'
                : '<span class="mdt-cit-av empty">' + esc(initials(nameOf(c))) + "</span>") +
              '<span class="mdt-cit-row-body">' +
                '<span class="mdt-cit-row-name">' + esc(nameOf(c)) + "</span>" +
                '<span class="mdt-cit-row-sub">' +
                  esc(c.dateofbirth || c.dob || "—") +
                  (c.phone || c.phone_number ? " · " + esc(c.phone || c.phone_number) : "") +
                "</span>" +
                (c.job_label || c.job ? '<span class="mdt-cit-row-job">' + esc(c.job_label || c.job) + "</span>" : "") +
              "</span></button>";
          }).join("") : '<div class="mdt-empty">Aucun citoyen trouvé</div>') +
        "</div>" +
      "</aside>" +
      '<section class="mdt-citizens-panel">' +
        (sel ? citizenCard(sel) : '<div class="mdt-cit-empty">' +
          '<div class="mdt-cit-empty-ico">👤</div>' +
          "<h3>Fiche citoyen</h3>" +
          "<p>Sélectionne un citoyen dans la liste pour afficher sa fiche, ses documents et ses véhicules.</p>" +
        "</div>") +
      "</section></div>";
  }

  function citizenCard(c) {
    var photo = c.photo || c.mugshot || "";
    var jobLabel = c.job_label || c.job || "—";
    var ppaOn = !!(c.ppa || c.hasPPA);
    var wanted = !!(c.wanted);
    var vehicles = asArray(c.vehicles);
    var actions = [
      { form: "criminal_record", label: "Casier", cls: "act-casier" },
      { form: "intervention_report", label: "Intervention", cls: "act-interv" },
      { form: "arrest_report", label: "Arrestation", cls: "act-arrest" },
      { form: "complaint", label: "Plainte", cls: "act-complaint" },
      { form: "deposition", label: "Déposition", cls: "act-complaint" },
      { form: "warrant", label: "Mandat", cls: "act-warrant" },
    ];
    var tabs = [
      { id: "casier", label: "Casier" },
      { id: "intervention", label: "Interventions" },
      { id: "arrest", label: "Arrestations" },
      { id: "complaints", label: "Plaintes" },
      { id: "depositions", label: "Dépositions" },
    ];
    var recs = sortAlpha(state.records, function (r) { return r.title || r.offense || ""; });
    var sum = state.casierSummary || {};
    var badges = "";
    if (wanted) badges += '<span class="mdt-badge red">Recherché</span>';
    if (ppaOn) badges += '<span class="mdt-badge green">PPA</span>';
    if (c.online) badges += '<span class="mdt-badge">En ligne</span>';
    if (state.recordTab === "casier" && (sum.active || 0) > 0) {
      badges += '<span class="mdt-badge purple">' + sum.active + " inscription" + (sum.active > 1 ? "s" : "") + "</span>";
    }

    return '<div class="mdt-citizen-card">' +
      '<header class="mdt-citizen-hero">' +
        (photo ? '<img class="mdt-mug" src="' + esc(photo) + '" alt=""/>' : '<div class="mdt-mug mdt-mug-empty">' + esc(initials(nameOf(c))) + "</div>") +
        '<div class="mdt-citizen-hero-main">' +
          '<div class="mdt-citizen-hero-top">' +
            '<div><div class="mdt-profile-name">' + esc(nameOf(c)) + "</div>" +
            (badges ? '<div class="mdt-citizen-badges">' + badges + "</div>" : "") +
            (wanted && c.wanted_reason ? '<p class="mdt-citizen-wanted">' + esc(c.wanted_reason) + "</p>" : "") +
            "</div>" +
            '<button type="button" class="mdt-btn ghost sm" data-clear-sel>Fermer</button>' +
          "</div>" +
          '<div class="mdt-kv mdt-citizen-kv">' +
            kv("Naissance", c.dateofbirth || c.dob) +
            kv("Téléphone", c.phone_number || c.phone) +
            kv("Métier", jobLabel + (c.grade_label ? " · " + c.grade_label : "")) +
            kv("Sexe", sexLabel(c.sex)) +
            kv("Taille", c.height ? (String(c.height).indexOf("cm") >= 0 ? c.height : c.height + " cm") : "—") +
            kv("Adresse", c.address) +
          "</div>" +
        "</div>" +
      "</header>" +

      (vehicles.length ? (
        '<div class="mdt-citizen-block">' +
          '<div class="mdt-citizen-block-head"><h4>Véhicules</h4><span class="c">' + vehicles.length + "</span></div>" +
          '<div class="mdt-citizen-vehs">' + vehicles.slice(0, 8).map(function (v) {
            var st = v.pounded ? "Fourrière" : (v.stored ? "Garage" : "Dehors");
            return '<div class="mdt-citizen-veh"><b>' + esc(v.plate || "—") + "</b><s>" + esc(v.model || v.vehName || "Véhicule") +
              '</s><span class="mdt-badge' + (v.pounded ? " orange" : "") + '">' + esc(st) + "</span></div>";
          }).join("") +
          (vehicles.length > 8 ? '<div class="mdt-citizen-veh more">+' + (vehicles.length - 8) + " autres</div>" : "") +
        "</div></div>"
      ) : "") +

      '<div class="mdt-citizen-block">' +
        '<div class="mdt-citizen-block-head"><h4>Actions</h4></div>' +
        '<div class="mdt-action-grid">' +
          actions.map(function (a) {
            return '<button type="button" class="mdt-act ' + a.cls + '" data-open-form="' + a.form + '">' + esc(a.label) + "</button>";
          }).join("") +
          '<button type="button" class="mdt-act act-ppa' + (ppaOn ? " on" : "") + '" data-toggle-ppa="' + esc(c.identifier) + '">PPA ' + (ppaOn ? "ON" : "OFF") + "</button>" +
          '<button type="button" class="mdt-act act-wanted" data-add-wanted="' + esc(c.identifier) + '">Avis de recherche</button>' +
        "</div>" +
      "</div>" +

      '<div class="mdt-citizen-block">' +
        '<div class="mdt-citizen-block-head"><h4>Registres</h4><span class="c">' + recs.length + "</span></div>" +
        '<div class="mdt-tabs">' + tabs.map(function (t) {
          return '<button type="button" class="mdt-tab' + (state.recordTab === t.id ? " on" : "") + '" data-rec-tab="' + t.id + '">' + t.label + "</button>";
        }).join("") + "</div>" +
        (state.recordTab === "casier" ? casierSummaryStrip(sum) : "") +
        (state.recordTab === "intervention" ? intervSummaryStrip(state.intervSummary || {}) : "") +
        (state.recordTab === "arrest" ? arrestSummaryStrip(state.arrestSummary || {}) : "") +
        (state.recordTab === "complaints" ? complaintSummaryStrip(state.complaintSummary || {}) : "") +
        (state.recordTab === "depositions" ? depositionSummaryStrip(state.depositionSummary || {}) : "") +
        (function () {
          if (!recs.length) return '<div class="mdt-empty">Aucun document dans cet onglet</div>';
          if (state.recordTab === "casier") {
            var filtered = filteredCasierRecords(recs);
            if (!filtered.length) return '<div class="mdt-empty">Aucune inscription pour ce filtre</div>';
            return '<div class="mdt-citizen-recs">' + filtered.map(casierRecordRow).join("") + "</div>";
          }
          if (state.recordTab === "intervention") {
            var ifiltered = filteredIntervRecords(recs);
            if (!ifiltered.length) return '<div class="mdt-empty">Aucun rapport pour ce filtre</div>';
            return '<div class="mdt-citizen-recs">' + ifiltered.map(intervRecordRow).join("") + "</div>";
          }
          if (state.recordTab === "arrest") {
            var afiltered = filteredArrestRecords(recs);
            if (!afiltered.length) return '<div class="mdt-empty">Aucun rapport pour ce filtre</div>';
            return '<div class="mdt-citizen-recs">' + afiltered.map(arrestRecordRow).join("") + "</div>";
          }
          if (state.recordTab === "complaints") {
            var cfiltered = filteredComplaintRecords(recs);
            if (!cfiltered.length) return '<div class="mdt-empty">Aucune plainte pour ce filtre</div>';
            return '<div class="mdt-citizen-recs">' + cfiltered.map(complaintRecordRow).join("") + "</div>";
          }
          if (state.recordTab === "depositions") {
            var dfiltered = filteredDepositionRecords(recs);
            if (!dfiltered.length) return '<div class="mdt-empty">Aucune déposition pour ce filtre</div>';
            return '<div class="mdt-citizen-recs">' + dfiltered.map(depositionRecordRow).join("") + "</div>";
          }
          return '<div class="mdt-citizen-recs">' + recs.map(function (r) {
            var data = r.data || {};
            return '<div class="mdt-row"><div class="grow"><div class="t">' + esc(r.title || r.offense || data.charges || "Document") + '</div><div class="s">' + esc(r.created_at || "") + " · " + esc(r.author_name || "") + "</div></div>" +
              '<button class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
              '<button class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Suppr.</button></div>';
          }).join("") + "</div>";
        })() +
      "</div>" +
    "</div>";
  }

  function asArray(list) {
    if (Array.isArray(list)) return list;
    if (!list || typeof list !== "object") return [];
    var out = [];
    Object.keys(list).forEach(function (k) {
      if (/^\d+$/.test(k)) out.push(list[k]);
    });
    return out;
  }
  function sortAlpha(list, keyFn) {
    var arr = asArray(list).slice();
    arr.sort(function (a, b) {
      return String(keyFn(a) || "").localeCompare(String(keyFn(b) || ""), "fr", { sensitivity: "base" });
    });
    return arr;
  }

  function pageOfficers() {
    var list = sortAlpha(state.officers || [], function (o) { return o.name || nameOf(o); });
    var canEdit = !!(state.data && state.data.isBoss) || state.unitsIsBoss;
    var gaps = state.matriculeGaps || [];
    return (canEdit
      ? '<div class="mdt-card" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
          '<button class="mdt-btn" id="btn-rebuild-mats">Mettre à jour les matricules</button>' +
          (gaps.length
            ? '<span class="mdt-badge orange">Trous : ' + esc(gaps.join(", ")) + "</span>"
            : '<span class="mdt-badge green">Aucun trou</span>') +
          '<span style="color:var(--muted);font-size:12px">Renumérote 1, 2, 3… (haut grade uniquement)</span>' +
        "</div>"
      : "") +
      '<div class="mdt-card"><table class="mdt-table"><thead><tr><th>Nom</th><th>Grade</th><th>Matricule</th><th>Statut</th>' + (canEdit ? "<th></th>" : "") + "</tr></thead><tbody>" +
      (list.length ? list.map(function (o) {
        var status = o.online
          ? (o.onDuty ? '<span class="mdt-badge green">En service</span>' : '<span class="mdt-badge">Hors service</span>')
          : '<span class="mdt-badge">Hors ligne</span>';
        return "<tr><td>" + esc(o.name || nameOf(o)) + "</td><td>" + esc(o.grade_label || o.grade || "—") + "</td><td>" + esc(o.matricule || "—") + "</td><td>" + status + "</td>" +
          (canEdit ? '<td><button class="mdt-btn ghost sm" data-edit-mat="' + esc(o.identifier) + '" data-mat-name="' + esc(o.name || nameOf(o)) + '" data-mat-cur="' + esc(o.matricule || "") + '">Modifier</button></td>' : "") +
          "</tr>";
      }).join("") : '<tr><td colspan="5">Aucun officier</td></tr>') + "</tbody></table></div>";
  }

  function pagePermissions() {
    if (!canEditMdtPerms()) {
      return empty("Haut grade requis pour gérer les permissions.");
    }
    var cards = (state.gradePermCards || []).slice().sort(function (a, b) {
      return (Number(b.grade) || 0) - (Number(a.grade) || 0);
    });
    var topLevels = {};
    cards.slice(0, 2).forEach(function (c) { topLevels[String(c.grade)] = true; });

    var sel = cards.find(function (c) { return String(c.grade) === String(state.selectedPermGrade); }) || cards[0];
    if (sel && state.selectedPermGrade == null) state.selectedPermGrade = sel.grade;

    var groups = {};
    var order = [];
    ((sel && sel.permissions) || []).forEach(function (p) {
      var cat = p.category || "Autre";
      if (!groups[cat]) { groups[cat] = []; order.push(cat); }
      groups[cat].push(p);
    });
    order.sort(function (a, b) {
      if (a === "Tablette") return -1;
      if (b === "Tablette") return 1;
      return String(a).localeCompare(String(b), "fr");
    });

    function permEnabledCount(c) {
      return ((c && c.permissions) || []).filter(function (p) { return p.enabled; }).length;
    }
    function hasTabletPerm(c) {
      return ((c && c.permissions) || []).some(function (p) { return p.name === "manage_patrols" && p.enabled; });
    }

    return '<div class="mdt-perms">' +
      '<div class="mdt-perms-grades">' +
        '<div class="mdt-perms-grades-head"><h4>Grades</h4><span class="c">' + cards.length + "</span></div>" +
        '<p class="mdt-perms-hint">Du plus haut au plus bas. Les 2 premiers ont Tablette par défaut.</p>' +
        (cards.length ? '<div class="mdt-perms-grade-list">' + cards.map(function (c, idx) {
          var active = String(c.grade) === String(state.selectedPermGrade);
          var enabled = permEnabledCount(c);
          var total = (c.permissions || []).length;
          var badges = "";
          if (c.isBoss) badges += '<span class="mdt-status-pill st-ok">Boss</span>';
          if (hasTabletPerm(c) || topLevels[String(c.grade)]) {
            badges += '<span class="mdt-status-pill st-busy">Tablette</span>';
          }
          if (idx < 2) badges += '<span class="mdt-status-pill st-pause">Top ' + (idx + 1) + "</span>";
          return '<button type="button" class="mdt-perm-grade' + (active ? " on" : "") + (c.isBoss ? " boss" : "") + '" data-perm-grade="' + esc(c.grade) + '">' +
            '<span class="mdt-perm-grade-num">' + esc(c.grade) + "</span>" +
            '<span class="mdt-perm-grade-body">' +
              '<span class="mdt-perm-grade-title">' + esc(c.label || c.name || ("Grade " + c.grade)) + "</span>" +
              '<span class="mdt-perm-grade-meta">' +
                (c.name && c.name !== c.label ? '<span class="mdt-perm-grade-key">' + esc(c.name) + "</span>" : "") +
                '<span class="mdt-perm-grade-count">' + enabled + "/" + total + " droits</span>" +
              "</span>" +
              (badges ? '<span class="mdt-perm-grade-badges">' + badges + "</span>" : "") +
            "</span></button>";
        }).join("") + "</div>" : empty("Aucun grade")) +
      "</div>" +
      '<div class="mdt-perms-detail">' +
        (sel ? (
          '<div class="mdt-perms-detail-head">' +
            '<span class="mdt-perm-grade-num lg">' + esc(sel.grade) + "</span>" +
            '<div><h4>' + esc(sel.label || sel.name) + "</h4>" +
            '<p class="lead" style="margin:0;opacity:.75">' +
              (sel.name ? esc(sel.name) + " · " : "") +
              "Niveau " + esc(sel.grade) +
              (sel.isBoss ? " · Grade boss" : "") +
              (topLevels[String(sel.grade)] ? " · 2 plus hauts grades" : "") +
            "</p></div></div>" +
          '<p class="mdt-perms-hint" style="margin-bottom:12px">Catégorie <b>Tablette</b> : assigner / déplacer / retirer les effectifs des patrouilles.</p>' +
          order.map(function (cat) {
            var highlight = cat === "Tablette" ? " mdt-perms-cat-tablet" : "";
            return '<div class="mdt-card mdt-perms-cat' + highlight + '"><h4>' + esc(cat) + "</h4>" +
              groups[cat].map(function (p) {
                return '<div class="mdt-ios-row" data-toggle-grade-perm="' + esc(p.name) + '" data-perm-grade-id="' + esc(sel.grade) + '">' +
                  '<div class="meta"><b>' + esc(p.label || p.name) + "</b><s>" + esc(p.name) + "</s></div>" +
                  '<span class="mdt-switch' + (p.enabled ? " on" : "") + '"><i></i></span></div>';
              }).join("") +
            "</div>";
          }).join("")
        ) : empty("Sélectionnez un grade")) +
      "</div></div>";
  }

  function pageDispatch() {
    var units = state.units || [];
    var manage = canManagePatrols();
    var sel = units.find(function (u) { return String(u.id) === String(state.selectedUnitId); });
    function officerUnitName(o) {
      for (var i = 0; i < units.length; i++) {
        var u = units[i];
        var inUnit = (u.members || []).some(function (m) {
          return (m.serverId && String(m.serverId) === String(o.serverId)) ||
            (m.identifier && o.identifier && m.identifier === o.identifier);
        });
        if (inUnit) return u.name;
      }
      return null;
    }
    function inSelected(o) {
      if (!sel) return false;
      return (sel.members || []).some(function (m) {
        return (m.serverId && String(m.serverId) === String(o.serverId)) ||
          (m.identifier && o.identifier && m.identifier === o.identifier);
      });
    }
    var pool = (state.officers || []).filter(function (o) {
      if (!o.online || !o.serverId) return false;
      if (sel) return !inSelected(o);
      return !officerUnitName(o);
    });
    var statuses = [
      { id: "disponible", label: "Disponible", cls: "st-ok" },
      { id: "occupe", label: "Occupé", cls: "st-busy" },
      { id: "en_pause", label: "En pause", cls: "st-pause" },
      { id: "indisponible", label: "Indisponible", cls: "st-off" },
    ];
    function statusMeta(id) {
      return statuses.find(function (s) { return s.id === id; }) || statuses[0];
    }

    return '<div class="mdt-dispatch">' +
      '<div class="mdt-card" style="margin-bottom:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<button class="mdt-btn" id="btn-create-patrol">+ Créer une patrouille</button>' +
        (state.myUnitId ? '<button class="mdt-btn ghost" id="btn-leave-patrol">Quitter ma patrouille</button>' : "") +
        (manage ? '<span class="lead" style="margin:0;opacity:.7">Permission Tablette : tu peux assigner / retirer</span>' : "") +
      "</div>" +
      '<div class="mdt-patrol-cols">' +
        '<div class="mdt-patrol"><h4>Patrouilles <span class="c">' + units.length + "</span></h4>" +
          (units.length ? units.map(function (u) {
            var st = statusMeta(u.status || "disponible");
            return '<div class="unit unit-card' + (String(u.id) === String(state.selectedUnitId) ? " on" : "") + '" data-sel-unit="' + u.id + '">' +
              '<div class="unit-top"><b>' + esc(u.name) + '</b><span class="mdt-status-pill ' + st.cls + '">' + esc(st.label) + "</span></div>" +
              '<span class="unit-sub">' + ((u.members && u.members.length) || 0) + " agents</span></div>";
          }).join("") : empty("Aucune patrouille")) +
        "</div>" +
        '<div class="mdt-patrol"><div class="mdt-patrol-detail-head"><h4>Détail</h4>' +
          (sel ? '<button type="button" class="mdt-btn ghost sm" data-close-unit title="Fermer">✕ Fermer</button>' : "") +
        "</div>" +
          (sel ? (
            '<div class="unit"><b>' + esc(sel.name) + "</b></div>" +
            '<div class="mdt-field" style="margin:8px 0"><label>Statut</label><select data-unit-status="' + sel.id + '" data-autosave-status="' + sel.id + '">' +
              statuses.map(function (s) {
                return '<option value="' + s.id + '"' + ((sel.status || "disponible") === s.id ? " selected" : "") + ">" + s.label + "</option>";
              }).join("") +
            "</select></div>" +
            '<div class="mdt-field"><label>Véhicule</label><input data-unit-vehicle="' + sel.id + '" value="' + esc(sel.vehicle || "") + '" placeholder="Plaque / modèle"/></div>' +
            '<div class="mdt-field"><label>Armes à bord</label><input data-unit-weapons="' + sel.id + '" value="' + esc(sel.weapons || "") + '" placeholder="Dotation…"/></div>' +
            '<button class="mdt-btn sm" style="margin:8px 0" data-save-unit="' + sel.id + '">Enregistrer</button>' +
            "<h4 style=\"margin-top:12px\">Agents</h4>" +
            rows(sel.members || [], function (m) {
              return '<div class="mdt-row"><div class="grow"><div class="t">' + esc(m.name) + '</div><div class="s">' + esc(m.grade_label || "") + " · Mat. " + esc(m.matricule || "—") + "</div></div>" +
                (manage && m.serverId ? '<button type="button" class="mdt-btn sm danger" data-remove-member="' + esc(sel.id) + '" data-remove-sid="' + esc(m.serverId) + '">Retirer</button>' : "") +
                "</div>";
            })
          ) : empty("Sélectionnez une patrouille")) +
        "</div>" +
        '<div class="mdt-patrol"><h4>' + (manage && sel ? "Effectifs à placer" : "Effectifs disponibles") + ' <span class="c">' + pool.length + "</span></h4>" +
          (manage && !sel ? '<p class="lead" style="margin:0 0 8px;opacity:.7">Sélectionne une patrouille pour assigner ou déplacer.</p>' : "") +
          rows(pool, function (o) {
            var cur = officerUnitName(o);
            var label = cur ? "Déplacer" : "Assigner";
            return '<div class="mdt-row"><div class="grow"><div class="t">' + esc(o.name || nameOf(o)) + '</div><div class="s">' + esc(o.grade_label || "") + " · " + esc(o.matricule || "—") +
              (cur ? " · " + esc(cur) : "") + "</div></div>" +
              (manage && state.selectedUnitId ? '<button type="button" class="mdt-btn sm" data-assign-unit="' + state.selectedUnitId + '" data-assign-sid="' + esc(o.serverId) + '">' + label + "</button>" : "") +
              "</div>";
          }) +
        "</div>" +
      "</div></div>";
  }

  var ALERT_KIND_META = {
    gofast: { label: "Go Fast", cls: "gofast", group: "gofast" },
    atm: { label: "ATM", cls: "heist", group: "heist" },
    supermarket: { label: "Superette", cls: "heist", group: "heist" },
    fleeca: { label: "Fleeca", cls: "heist", group: "heist" },
    pacific: { label: "Pacific", cls: "heist", group: "heist" },
    jewelry: { label: "Bijouterie", cls: "heist", group: "heist" },
    burglary: { label: "Cambriolage", cls: "heist", group: "heist" },
    drugdeal: { label: "Drogue", cls: "drug", group: "drug" },
    vehicle_alarm: { label: "Alarme", cls: "illegal", group: "illegal" },
    gunshot: { label: "Tirs", cls: "gunshot", group: "gunshot" },
    illegal: { label: "Illégal", cls: "illegal", group: "illegal" },
  };

  function alertGroupOf(a) {
    if (!a) return "illegal";
    if (a.group) return a.group;
    var meta = ALERT_KIND_META[a.kind];
    return (meta && meta.group) || "illegal";
  }

  function filteredAlerts() {
    var q = String(state.alertMapQuery || "").trim().toLowerCase();
    var tab = state.alertMapTab || "all";
    return (state.alerts || []).filter(function (a) {
      if (a.cleared) return false;
      var group = alertGroupOf(a);
      if (tab === "gunshot" && group !== "gunshot") return false;
      if (tab === "heist" && group !== "heist") return false;
      if (tab === "gofast" && group !== "gofast") return false;
      if (tab === "drug" && group !== "drug") return false;
      if (tab === "illegal" && group !== "illegal" && group !== "heist" && group !== "gofast" && group !== "drug") return false;
      if (!q) return true;
      var hay = [a.title, a.message, a.kind, a.district, group].join(" ").toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  function pageAlerts() {
    var alerts = filteredAlerts();
    var tab = state.alertMapTab || "all";
    function tabBtn(id, label) {
      return '<button type="button" class="mdt-plans-tab' + (tab === id ? " on" : "") + '" data-alert-tab="' + id + '">' + esc(label) + "</button>";
    }
    return '<div class="mdt-plans">' +
      '<div class="mdt-plans-stage">' +
        '<div class="mdt-plans-map" id="mdt-alert-map"></div>' +
        '<div class="mdt-plans-controls">' +
          '<button type="button" class="mdt-plans-ctrl" data-map-zoom="in" title="Zoom +">+</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-zoom="out" title="Zoom −">−</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-recenter title="Ma position">◎</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-layers title="Calques">▦</button>' +
        "</div>" +
        '<div class="mdt-plans-zoom-pill" id="mdt-plans-zoom">—</div>' +
        '<div class="mdt-plans-attrib">© gtadb.org · CC BY 4.0</div>' +
      "</div>" +
      '<div class="mdt-plans-drawer">' +
        '<div class="mdt-plans-tabs">' +
          tabBtn("all", "Toutes") +
          tabBtn("heist", "Braquages") +
          tabBtn("gofast", "Go Fast") +
          tabBtn("drug", "Drogue") +
          tabBtn("gunshot", "Tirs") +
          '<span class="mdt-plans-tab-count">' + alerts.length + "</span>" +
        "</div>" +
        '<div class="mdt-plans-search">' +
          '<input class="mdt-search" id="q-alert" placeholder="Rechercher des alertes" value="' + esc(state.alertMapQuery || "") + '"/>' +
        "</div>" +
        '<div class="mdt-plans-list">' +
          (alerts.length ? alerts.map(function (a) {
            var meta = ALERT_KIND_META[a.kind] || ALERT_KIND_META.illegal;
            var kindCls = a.kind === "gunshot" || a.kind === "gofast" ? "red" : (meta.group === "drug" ? "blue" : "orange");
            var badge = meta.label || a.kind || "alerte";
            var taken = a.status === "taken" && a.takenByUnitId;
            var inPatrol = state.myUnitId != null && state.myUnitId !== "";
            var mine = taken && inPatrol && Number(a.takenByUnitId) === Number(state.myUnitId);
            var patrolLabel = a.takenByUnitName || "patrouille";
            var msg = esc(a.message || a.district || "");
            var statusLine;
            if (taken) {
              statusLine = '<span class="mdt-alert-taken-line">Alerte prise en cours — '
                + esc(patrolLabel)
                + (a.takenByName ? (" · " + esc(a.takenByName)) : "")
                + "</span>"
                + (msg ? ('<span class="mdt-alert-msg">' + msg + "</span>") : "");
            } else {
              statusLine = msg || "En attente d'une patrouille";
            }
            var actions = '<button type="button" class="mdt-btn sm ghost" data-alert-wp="' + esc(a.id) + '">GPS</button>';
            if (!taken && inPatrol) {
              actions += '<button type="button" class="mdt-btn sm" data-alert-take="' + esc(a.id) + '">Prendre</button>';
            } else if (!taken && !inPatrol) {
              actions += '<button type="button" class="mdt-btn sm ghost" data-alert-need-patrol="1" title="Rejoins une patrouille">Patrouille requise</button>';
            } else if (mine) {
              actions += '<button type="button" class="mdt-btn sm danger" data-alert-finish="' + esc(a.id) + '">Terminer</button>';
            }
            return '<div class="mdt-plans-item' + (taken ? " is-taken" : "") + (mine ? " is-mine" : "") + '" data-alert-focus="' + esc(a.id) + '">' +
              '<div class="grow"><div class="t">' + esc(a.title || "Alerte") +
              ' <span class="mdt-badge ' + kindCls + '">' + esc(badge) + "</span>" +
              (taken ? ' <span class="mdt-badge green">En cours</span>' : "") +
              "</div>" +
              '<div class="s">' + statusLine + "</div></div>" +
              actions + "</div>";
          }).join("") : '<div class="mdt-empty">Aucune alerte — braquages, gofast, drogue, tirs…</div>') +
        "</div>" +
      "</div></div>";
  }

  // Même pack + rendu que l'app Plans du téléphone (pas Leaflet — les tuiles 1024px cassent au zoom).
  var GTA_TILE_SIZE = 1024;
  var GTA_MAX_ZOOM = 6;
  var GTA_TILE_BASE = "https://sd-maptiles.pages.dev";
  var GTA_WORLD = { xMin: -5355, xMax: 6167, yMin: -3833, yMax: 7688 };

  function gtaStyleId(style) {
    return style === "atlas" ? "atlas" : "satellite";
  }

  function gtaStyleMaxZoom(style) {
    return gtaStyleId(style) === "atlas" ? 5 : GTA_MAX_ZOOM;
  }

  function gtaTileUrl(style, z, x, y) {
    return GTA_TILE_BASE + "/" + gtaStyleId(style) + "/" + z + "/" + x + "/" + y + ".jpg?v=6";
  }

  function worldToPct(x, y) {
    var gx = Number(x) || 0;
    var gy = Number(y) || 0;
    var left = (gx - GTA_WORLD.xMin) / (GTA_WORLD.xMax - GTA_WORLD.xMin) * 100;
    var top = (GTA_WORLD.yMax - gy) / (GTA_WORLD.yMax - GTA_WORLD.yMin) * 100;
    return {
      left: Math.max(0, Math.min(100, left)),
      top: Math.max(0, Math.min(100, top)),
    };
  }

  function alertMarkerHtml(kind, title) {
    var meta = ALERT_KIND_META[kind] || ALERT_KIND_META.illegal;
    var cls = "mdt-plans-pin " + (meta.cls || "illegal");
    var label = title || meta.label || "Alerte";
    return '<div class="' + cls + '"></div><span class="mdt-plans-pin-label">' + esc(label) + "</span>";
  }

  function destroyAlertMap() {
    if (state._alertMap && typeof state._alertMap.destroy === "function") {
      try { state._alertMap.destroy(); } catch (_) {}
    }
    state._alertMap = null;
    state._alertMarkers = null;
    state._companyMarkers = null;
    state._braceletMarkers = null;
    state._alertPlayerMarker = null;
    state._alertMapLayerSat = null;
  }

  function filteredCompanies() {
    var q = String(state.plansQuery || "").trim().toLowerCase();
    return (state.companies || []).filter(function (c) {
      if (!q) return true;
      var hay = ((c.label || "") + " " + (c.address || "") + " " + (c.name || "")).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function pagePlansApp() {
    return '<div class="mdt-plans mdt-plans-app">' +
      '<div class="mdt-plans-stage">' +
        '<div class="mdt-plans-map" id="mdt-plans-app-map"></div>' +
        '<button type="button" class="mdt-plans-back" data-to-launcher title="Accueil">‹ Accueil</button>' +
        '<div class="mdt-plans-controls">' +
          '<button type="button" class="mdt-plans-ctrl" data-map-zoom="in" title="Zoom +">+</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-zoom="out" title="Zoom −">−</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-recenter title="Ma position">◎</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-layers title="Calques">▦</button>' +
        "</div>" +
        '<div class="mdt-plans-zoom-pill" id="mdt-plans-zoom">—</div>' +
        '<div class="mdt-plans-attrib">© gtadb.org · CC BY 4.0</div>' +
      "</div>" +
      '<div class="mdt-plans-drawer">' +
        '<div class="mdt-plans-tabs">' +
          '<button type="button" class="mdt-plans-tab on">Entreprises</button>' +
          '<span class="mdt-plans-tab-count" id="plans-co-count">0</span>' +
        "</div>" +
        '<div class="mdt-plans-search">' +
          '<input class="mdt-search" id="q-plans" placeholder="Rechercher une entreprise" value="' + esc(state.plansQuery || "") + '"/>' +
        "</div>" +
        '<div class="mdt-plans-list" id="plans-co-list"></div>' +
      "</div>" +
    "</div>";
  }

  function companyMarkerHtml(c) {
    var color = c.color || "#0a84ff";
    return '<div class="mdt-plans-pin company" style="background:' + esc(color) +
      ';box-shadow:0 0 0 4px ' + esc(color) + '44,0 2px 8px rgba(0,0,0,.45)"></div>' +
      '<span class="mdt-plans-pin-label">' + esc(c.label || c.name || "Entreprise") + "</span>";
  }

  function refreshPlansCompanyList() {
    var list = document.getElementById("plans-co-list");
    var countEl = document.getElementById("plans-co-count");
    var rows = filteredCompanies();
    if (countEl) countEl.textContent = String(rows.length);
    if (!list) return;
    if (!rows.length) {
      list.innerHTML = '<div class="mdt-empty" style="padding:16px">Aucune entreprise</div>';
      return;
    }
    list.innerHTML = rows.map(function (c) {
      var has = c.hasCoords !== false && isFinite(Number(c.x)) && isFinite(Number(c.y));
      return '<div class="mdt-plans-item' + (has ? "" : " is-disabled") + '" data-company-focus="' + esc(c.id) + '">' +
        '<div class="mdt-plans-pin company" style="background:' + esc(c.color || "#0a84ff") + '"></div>' +
        '<div class="grow"><div class="t">' + esc(c.label || c.name || "Entreprise") + "</div>" +
          '<div class="s">' + esc(c.address || (has ? "GPS disponible" : "Position inconnue")) + "</div></div>" +
        (has ? '<span class="chev">GPS</span>' : "") +
      "</div>";
    }).join("");
  }

  function syncCompanyMarkers() {
    var map = state._alertMap;
    if (!map || !map.markersEl) return;
    if (!state._companyMarkers) state._companyMarkers = {};
    var keep = {};
    filteredCompanies().forEach(function (c) {
      var ax = Number(c.x), ay = Number(c.y);
      if (!isFinite(ax) || !isFinite(ay)) return;
      var id = String(c.id || c.name || c.label);
      keep[id] = true;
      var node = state._companyMarkers[id];
      if (!node) {
        node = document.createElement("button");
        node.type = "button";
        node.className = "mdt-gmap-marker is-company";
        node.innerHTML = companyMarkerHtml(c);
        node.title = (c.label || "Entreprise") + " — clic = GPS";
        node.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var cur = (state.companies || []).find(function (x) { return String(x.id) === id; }) || c;
          nui("police:mdt:setWaypoint", { x: cur.x, y: cur.y, z: cur.z });
          if (state._alertMap && state._alertMap.centerOn) state._alertMap.centerOn(cur.x, cur.y, true);
        });
        map.markersEl.appendChild(node);
        state._companyMarkers[id] = node;
      } else {
        node.innerHTML = companyMarkerHtml(c);
      }
      node.dataset.x = String(ax);
      node.dataset.y = String(ay);
    });
    Object.keys(state._companyMarkers).forEach(function (id) {
      if (keep[id]) return;
      var node = state._companyMarkers[id];
      if (node && node.parentNode) node.parentNode.removeChild(node);
      delete state._companyMarkers[id];
    });
    if (typeof map.layoutMarkers === "function") map.layoutMarkers();
  }

  function focusCompanyOnMap(id) {
    var c = (state.companies || []).find(function (x) { return String(x.id) === String(id); });
    if (!c || !isFinite(Number(c.x)) || !isFinite(Number(c.y))) return;
    nui("police:mdt:setWaypoint", { x: c.x, y: c.y, z: c.z });
    if (state._alertMap && state._alertMap.centerOn) state._alertMap.centerOn(c.x, c.y, true);
  }

  function loadMapCompanies() {
    return nui("police:mdt:getMapCompanies").then(function (d) {
      state.companies = Array.isArray(d) ? d : [];
      return state.companies;
    }).catch(function () {
      state.companies = [];
      return state.companies;
    });
  }

  function updatePlansZoomPill() {
    var el = document.getElementById("mdt-plans-zoom");
    var map = state._alertMap;
    if (!el || !map || typeof map.getZoomPct !== "function") return;
    el.textContent = map.getZoomPct() + "%";
  }

  function syncAlertMapMarkers() {
    var map = state._alertMap;
    if (!map || !map.markersEl) return;
    if (!state._alertMarkers) state._alertMarkers = {};
    var keep = {};
    filteredAlerts().forEach(function (a) {
      if (a.cleared) return;
      var id = String(a.id);
      var ax = Number(a.x), ay = Number(a.y);
      if (!isFinite(ax) || !isFinite(ay)) return;
      keep[id] = true;
      var node = state._alertMarkers[id];
      if (!node) {
        node = document.createElement("button");
        node.type = "button";
        node.className = "mdt-gmap-marker" + (a.kind === "gofast" ? " is-gofast" : "");
        node.innerHTML = alertMarkerHtml(a.kind, a.title);
        node.title = (a.title || "Alerte") + " — clic = GPS";
        node.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var cur = (state.alerts || []).find(function (x) { return String(x.id) === id; }) || a;
          nui("police:mdt:setWaypoint", { x: cur.x, y: cur.y, z: cur.z });
          if (state._alertMap && state._alertMap.centerOn) state._alertMap.centerOn(cur.x, cur.y, true);
        });
        map.markersEl.appendChild(node);
        state._alertMarkers[id] = node;
      } else {
        node.innerHTML = alertMarkerHtml(a.kind, a.title);
      }
      node.dataset.x = String(ax);
      node.dataset.y = String(ay);
    });
    Object.keys(state._alertMarkers).forEach(function (id) {
      if (keep[id]) return;
      var node = state._alertMarkers[id];
      if (node && node.parentNode) node.parentNode.removeChild(node);
      delete state._alertMarkers[id];
    });
    if (typeof map.layoutMarkers === "function") map.layoutMarkers();
  }

  function mountPlansMap() {
    mountGtaMap("mdt-plans-app-map", function () {
      state._alertMarkers = state._alertMarkers || {};
      syncCompanyMarkers();
      refreshPlansCompanyList();
    });
  }

  function mountAlertMap() {
    mountGtaMap("mdt-alert-map", function () {
      syncAlertMapMarkers();
    });
  }

  function mountGtaMap(elId, onReady) {
    var el = document.getElementById(elId);
    if (!el) return;
    if (state._alertMap && state._alertMap.root === el) {
      if (typeof onReady === "function") onReady();
      return;
    }
    destroyAlertMap();

    // Markers hors du stage (overlay viewport) — sinon CEF les perd au zoom.
    el.innerHTML =
      '<div class="mdt-gmap-vp">' +
        '<div class="mdt-gmap-stage"><div class="mdt-gmap-tiles"></div></div>' +
        '<div class="mdt-gmap-markers"></div>' +
      "</div>";

    var vp = el.querySelector(".mdt-gmap-vp");
    var stage = el.querySelector(".mdt-gmap-stage");
    var tilesEl = el.querySelector(".mdt-gmap-tiles");
    var markersEl = el.querySelector(".mdt-gmap-markers");

    var style = gtaStyleId(state.alertMapLayer);
    var maxZ = gtaStyleMaxZoom(style);
    var vw = 0, vh = 0, side = 1;
    var scale = 1;
    var tx = 0, ty = 0;
    var minScale = 1;
    var maxScale = Math.pow(2, Math.min(maxZ, 5)); // cap pour rester stable en CEF
    var dragging = false;
    var lastX = 0, lastY = 0;
    var moved = 0;
    var destroyed = false;
    var tileCacheKey = "";
    var stagePow = 1;

    function clampPan() {
      var S = side * scale;
      var maxX = Math.max(0, (S - vw) / 2);
      var maxY = Math.max(0, (S - vh) / 2);
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
    }

    function discretePow() {
      // Comme Plans : taille DOM = side * 2^n, zoom fin via CSS scale.
      var n = Math.round(Math.log2(Math.max(1, scale)));
      n = Math.max(0, Math.min(maxZ, n));
      return Math.pow(2, n);
    }

    function tileZoomLevel() {
      var z = Math.round(Math.log2(Math.max(1, (side * scale) / GTA_TILE_SIZE)));
      return Math.max(0, Math.min(maxZ, z));
    }

    function worldToViewport(x, y) {
      var pct = worldToPct(x, y);
      var S = side * scale;
      return {
        x: (vw - S) / 2 + tx + (pct.left / 100) * S,
        y: (vh - S) / 2 + ty + (pct.top / 100) * S,
      };
    }

    function layoutMarkerNode(node) {
      if (!node) return;
      var ax = Number(node.dataset.x), ay = Number(node.dataset.y);
      if (!isFinite(ax) || !isFinite(ay)) return;
      var p = worldToViewport(ax, ay);
      node.style.left = p.x + "px";
      node.style.top = p.y + "px";
      node.style.display = "flex";
    }
    function layoutMarkers() {
      if (destroyed) return;
      Object.keys(state._alertMarkers || {}).forEach(function (id) {
        layoutMarkerNode(state._alertMarkers[id]);
      });
      Object.keys(state._companyMarkers || {}).forEach(function (id) {
        layoutMarkerNode(state._companyMarkers[id]);
      });
      Object.keys(state._braceletMarkers || {}).forEach(function (id) {
        layoutMarkerNode(state._braceletMarkers[id]);
      });
      if (state._alertPlayerMarker && state._alertPlayerMarker.dataset.x != null) {
        layoutMarkerNode(state._alertPlayerMarker);
      }
    }

    function renderTiles() {
      if (destroyed) return;
      var z = tileZoomLevel();
      var n = Math.pow(2, z);
      var stageSize = side * stagePow;
      var tSize = stageSize / n;
      // Viewport en coords stage (avant CSS scale E/pow)
      var cssScale = scale / stagePow;
      var x0 = (-((vw - side * scale) / 2 + tx)) / cssScale;
      var y0 = (-((vh - side * scale) / 2 + ty)) / cssScale;
      var visW = vw / cssScale;
      var visH = vh / cssScale;
      var pad = 1;
      var c0 = Math.max(0, Math.floor(x0 / tSize) - pad);
      var c1 = Math.min(n - 1, Math.floor((x0 + visW) / tSize) + pad);
      var r0 = Math.max(0, Math.floor(y0 / tSize) - pad);
      var r1 = Math.min(n - 1, Math.floor((y0 + visH) / tSize) + pad);
      var key = [style, z, stagePow, c0, c1, r0, r1].join(":");
      if (key === tileCacheKey && tilesEl.childNodes.length) return;
      tileCacheKey = key;

      // Fond z0 toujours présent (évite le trou bleu au zoom)
      var html = '<img class="mdt-gmap-tile mdt-gmap-tile-base" alt="" draggable="false" src="' +
        gtaTileUrl(style, 0, 0, 0) + '" style="left:0;top:0;width:100%;height:100%"/>';
      // Couche basse z2 si dispo (comme Plans) pour garder du détail pendant le chargement
      if (z >= 2) {
        var n2 = 4, t2 = stageSize / n2;
        for (var y2 = 0; y2 < n2; y2++) {
          for (var x2 = 0; x2 < n2; x2++) {
            html += '<img class="mdt-gmap-tile mdt-gmap-tile-low" alt="" draggable="false" decoding="async" src="' +
              gtaTileUrl(style, 2, x2, y2) +
              '" style="left:' + (x2 * t2) + "px;top:" + (y2 * t2) +
              "px;width:" + (t2 + 0.5) + "px;height:" + (t2 + 0.5) + 'px"/>';
          }
        }
      }
      if (z > 0 && z !== 2) {
        for (var yy = r0; yy <= r1; yy++) {
          for (var xx = c0; xx <= c1; xx++) {
            html += '<img class="mdt-gmap-tile" alt="" draggable="false" loading="eager" decoding="async" src="' +
              gtaTileUrl(style, z, xx, yy) +
              '" style="left:' + (xx * tSize) + "px;top:" + (yy * tSize) +
              "px;width:" + (tSize + 0.75) + "px;height:" + (tSize + 0.75) + 'px"/>';
          }
        }
      }
      tilesEl.innerHTML = html;
    }

    function applyView() {
      if (destroyed) return;
      clampPan();
      stagePow = discretePow();
      var stageSize = side * stagePow;
      var cssScale = scale / stagePow;
      var ox = (vw - side * scale) / 2 + tx;
      var oy = (vh - side * scale) / 2 + ty;
      stage.style.width = stageSize + "px";
      stage.style.height = stageSize + "px";
      stage.style.transform = "translate(" + ox + "px," + oy + "px) scale(" + cssScale + ")";
      stage.style.transformOrigin = "0 0";
      renderTiles();
      layoutMarkers();
      updatePlansZoomPill();
    }

    function measure() {
      vw = vp.clientWidth || el.clientWidth || 1;
      vh = vp.clientHeight || el.clientHeight || 1;
      side = Math.max(64, Math.min(vw, vh) - 12);
      minScale = 1;
      maxScale = Math.pow(2, Math.min(maxZ, 5));
      if (scale < minScale) scale = minScale;
      if (scale > maxScale) scale = maxScale;
      tileCacheKey = "";
      applyView();
    }

    function zoomBy(dir, cx, cy) {
      var prev = scale;
      var factor = dir > 0 ? 1.55 : 1 / 1.55;
      var next = Math.max(minScale, Math.min(maxScale, scale * factor));
      if (next === prev) return;
      var ax = cx == null ? vw / 2 : cx;
      var ay = cy == null ? vh / 2 : cy;
      var S = side * scale;
      var wx = (ax - ((vw - S) / 2 + tx)) / S;
      var wy = (ay - ((vh - S) / 2 + ty)) / S;
      scale = next;
      var S2 = side * scale;
      tx = ax - (vw - S2) / 2 - wx * S2;
      ty = ay - (vh - S2) / 2 - wy * S2;
      tileCacheKey = "";
      applyView();
    }

    function centerOnWorld(x, y, zoomIn) {
      var pct = worldToPct(x, y);
      if (zoomIn) scale = Math.max(scale, Math.min(maxScale, 6));
      var S = side * scale;
      tx = (0.5 - pct.left / 100) * S;
      ty = (0.5 - pct.top / 100) * S;
      tileCacheKey = "";
      applyView();
    }

    function fitWhole() {
      scale = minScale;
      tx = 0;
      ty = 0;
      measure();
    }

    function setPlayerMarker(x, y) {
      if (!state._alertPlayerMarker) {
        var node = document.createElement("div");
        node.className = "mdt-gmap-marker mdt-gmap-marker-me";
        node.innerHTML = '<div class="mdt-plans-me"></div>';
        markersEl.appendChild(node);
        state._alertPlayerMarker = node;
      }
      state._alertPlayerMarker.dataset.x = String(x);
      state._alertPlayerMarker.dataset.y = String(y);
      layoutMarkers();
    }

    function onPointerDown(e) {
      if (e.button != null && e.button !== 0) return;
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      vp.setPointerCapture && vp.setPointerCapture(e.pointerId);
    }
    function onPointerMove(e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      tx += dx;
      ty += dy;
      applyView();
    }
    function onPointerUp() { dragging = false; }
    function onWheel(e) {
      e.preventDefault();
      var rect = vp.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1 : -1, e.clientX - rect.left, e.clientY - rect.top);
    }

    vp.addEventListener("pointerdown", onPointerDown);
    vp.addEventListener("pointermove", onPointerMove);
    vp.addEventListener("pointerup", onPointerUp);
    vp.addEventListener("pointercancel", onPointerUp);
    vp.addEventListener("wheel", onWheel, { passive: false });

    var mapApi = {
      root: el,
      markersEl: markersEl,
      layoutMarkers: layoutMarkers,
      destroy: function () {
        destroyed = true;
        vp.removeEventListener("pointerdown", onPointerDown);
        vp.removeEventListener("pointermove", onPointerMove);
        vp.removeEventListener("pointerup", onPointerUp);
        vp.removeEventListener("pointercancel", onPointerUp);
        vp.removeEventListener("wheel", onWheel);
        el.innerHTML = "";
      },
      fitWhole: fitWhole,
      zoomIn: function () { zoomBy(1); },
      zoomOut: function () { zoomBy(-1); },
      centerOn: centerOnWorld,
      setPlayerMarker: setPlayerMarker,
      setStyle: function (next) {
        style = gtaStyleId(next);
        maxZ = gtaStyleMaxZoom(style);
        maxScale = Math.pow(2, Math.min(maxZ, 5));
        if (scale > maxScale) scale = maxScale;
        tileCacheKey = "";
        applyView();
      },
      getZoomPct: function () {
        if (maxScale <= minScale) return 0;
        return Math.round(((scale - minScale) / (maxScale - minScale)) * 100);
      },
    };

    state._alertMap = mapApi;
    state._alertMarkers = {};
    state._companyMarkers = {};
    fitWhole();
    setTimeout(function () { if (state._alertMap === mapApi) fitWhole(); }, 120);
    if (typeof onReady === "function") onReady();

    nui("police:mdt:getMyCoords").then(function (c) {
      if (!c || state._alertMap !== mapApi) return;
      setPlayerMarker(c.x, c.y);
    });
  }

  function focusAlertOnMap(id) {
    var a = (state.alerts || []).find(function (x) { return String(x.id) === String(id); });
    if (!a || !state._alertMap || !state._alertMap.centerOn) return;
    state._alertMap.centerOn(a.x, a.y, true);
  }

  function pageVehicles() {
    var v = state.vehicleSelected;
    var owner = (v && v.owner) || v || {};
    var photo = (owner && (owner.photo || owner.mugshot)) || (v && (v.photo || v.mugshot)) || "";
    var ownerName = nameOf(owner) || "—";
    var selectedPlate = v && v.plate;
    return '<div class="mdt-veh-page">' +
      '<div class="mdt-card mdt-veh-search">' +
        '<input class="mdt-search" id="q-veh" placeholder="Plaque, nom ou modèle…" value="' + esc(state.vehicleQuery) + '"/>' +
        '<button class="mdt-btn" id="btn-search-veh">Rechercher</button>' +
      "</div>" +
      '<div class="mdt-veh-grid">' +
        '<div class="mdt-card mdt-veh-results">' +
          '<div class="mdt-veh-results-head"><h3>Résultats</h3><span class="c">' + ((state.vehicles && state.vehicles.length) || 0) + "</span></div>" +
          '<div class="mdt-veh-results-list">' +
            ((state.vehicles && state.vehicles.length) ? state.vehicles.map(function (row) {
              var on = selectedPlate && String(row.plate) === String(selectedPlate);
              var ow = row.owner || row;
              var av = ow.photo || ow.mugshot || row.photo || row.mugshot || "";
              return '<button type="button" class="mdt-veh-row' + (on ? " on" : "") + '" data-sel-veh="' + esc(row.plate) + '">' +
                (av
                  ? '<img class="mdt-veh-row-av" src="' + esc(av) + '" alt=""/>'
                  : '<span class="mdt-veh-row-av empty">' + esc(initials(nameOf(ow))) + "</span>") +
                '<span class="mdt-veh-row-body">' +
                  '<span class="mdt-veh-row-plate">' + esc(row.plate) + "</span>" +
                  '<span class="mdt-veh-row-meta">' + esc(row.model || row.vehName || "—") + " · " + esc(nameOf(ow) || "Inconnu") + "</span>" +
                "</span></button>";
            }).join("") : '<div class="mdt-empty">Entrez une plaque puis Rechercher</div>') +
          "</div>" +
        "</div>" +
        (v
          ? (function () {
              var status = v.pounded ? "pound" : (v.stored ? "garage" : "out");
              var statusLabel = status === "pound" ? "Fourrière" : (status === "garage" ? "Garage" : "Dehors");
              return '<div class="mdt-card mdt-veh-owner">' +
                '<div class="mdt-veh-detail-top">' +
                  '<div class="mdt-veh-detail-plate">' +
                    '<span class="mdt-veh-detail-plate-label">Plaque</span>' +
                    '<span class="mdt-veh-detail-plate-value">' + esc(v.plate) + "</span>" +
                  "</div>" +
                  '<span class="mdt-veh-status mdt-veh-status-' + status + '">' + esc(statusLabel) + "</span>" +
                "</div>" +
                '<div class="mdt-veh-detail-model">' +
                  '<span class="mdt-veh-detail-model-label">Véhicule</span>' +
                  '<span class="mdt-veh-detail-model-value">' + esc(v.model || v.vehName || "—") + "</span>" +
                "</div>" +
                '<div class="mdt-veh-owner-block">' +
                  '<div class="mdt-veh-owner-block-title">Propriétaire</div>' +
                  '<div class="mdt-veh-owner-hero">' +
                    (photo
                      ? '<img class="mdt-mug mdt-veh-mug" src="' + esc(photo) + '" alt=""/>'
                      : '<div class="mdt-mug mdt-mug-empty mdt-veh-mug">' + esc(initials(ownerName)) + "</div>") +
                    '<div class="mdt-veh-owner-main">' +
                      '<div class="mdt-profile-name">' + esc(ownerName) + "</div>" +
                      '<div class="mdt-veh-owner-meta">' +
                        '<span>' + esc(owner.dateofbirth || "Naissance —") + "</span>" +
                        '<span>' + esc(owner.phone || "Tél. —") + "</span>" +
                      "</div>" +
                    "</div>" +
                  "</div>" +
                  '<div class="mdt-kv mdt-veh-kv">' +
                    kv("Naissance", owner.dateofbirth || "—") +
                    kv("Téléphone", owner.phone || "—") +
                  "</div>" +
                "</div>" +
                (owner.identifier
                  ? '<button class="mdt-btn mdt-veh-open-cit" data-pick="' + esc(owner.identifier) + '">Ouvrir le citoyen</button>'
                  : "") +
              "</div>";
            })()
          : '<div class="mdt-card mdt-veh-owner mdt-veh-owner-empty"><div class="mdt-empty">Sélectionne un véhicule pour voir la fiche</div></div>') +
      "</div></div>";
  }

  function pageWanted() {
    var d = state.dashboard || {};
    var wanted = sortAlpha(d.wantedCitizens || d.wantedNotices || d.wanted || [], function (w) { return w.citizen_name || w.name || nameOf(w); });
    var veh = d.wantedVehicles || [];
    return '<div class="mdt-grid mdt-grid-2"><div class="mdt-card"><h3>Personnes recherchées <span class="c">' + wanted.length + '</span></h3>' +
      '<button class="mdt-btn sm" id="btn-wanted-cit" style="margin-bottom:10px">+ Avis</button>' +
      rows(wanted, function (w) {
        return '<div class="mdt-row"><div class="grow" data-pick="' + esc(w.identifier || w.citizen_identifier || "") + '"><div class="t">' + esc(w.citizen_name || nameOf(w) || w.name) + '</div><div class="s">' + esc(w.reason || "") + " · " + esc(w.created_at || "") + '</div></div><button class="mdt-btn danger sm" data-rm-wanted="' + esc(w.id) + '">Retirer</button></div>';
      }) + '</div><div class="mdt-card"><h3>Véhicules recherchés <span class="c">' + veh.length + '</span></h3>' +
      '<button class="mdt-btn sm" id="btn-wanted-veh" style="margin-bottom:10px">+ Véhicule</button>' +
      rows(veh, function (v) {
        return '<div class="mdt-row"><div class="grow"><div class="t">' + esc(v.plate) + '</div><div class="s">' + esc(v.reason || "") + '</div></div><button class="mdt-btn danger sm" data-rm-wanted-veh="' + esc(v.id) + '">Retirer</button></div>';
      }) + "</div></div>";
  }

  function warrantStatusOf(w) {
    var st = String((w && w.status) || "open").toLowerCase();
    if (st === "closed" || st === "executed" || st === "cancelled") return st;
    return "open";
  }
  function warrantStatusLabel(st) {
    if (st === "closed") return "Clôturé";
    if (st === "executed") return "Exécuté";
    if (st === "cancelled") return "Annulé";
    return "Ouvert";
  }
  function warrantTypeOf(w) {
    var t = String((w && w.warrant_type) || "search").toLowerCase();
    if (t === "arrest" || t === "appearance") return t;
    return "search";
  }
  function warrantTypeLabel(t) {
    if (t === "arrest") return "Arrestation";
    if (t === "appearance") return "Comparution";
    return "Recherche";
  }
  function filteredWarrants(list) {
    var f = state.warrantFilter || "all";
    var q = String(state.warrantQuery || "").trim().toLowerCase();
    return (list || []).filter(function (w) {
      var st = warrantStatusOf(w);
      if (f === "open" || f === "closed" || f === "executed" || f === "cancelled") {
        if (st !== f) return false;
      }
      if (f === "arrest" || f === "search" || f === "appearance") {
        if (warrantTypeOf(w) !== f) return false;
      }
      if (!q) return true;
      var blob = [w.citizen_name, w.reason, w.location, w.description, w.author_name, w.warrant_type].join(" ").toLowerCase();
      return blob.indexOf(q) >= 0;
    }).sort(function (a, b) {
      return String(a.citizen_name || "").localeCompare(String(b.citizen_name || ""), "fr", { sensitivity: "base" });
    });
  }
  function warrantSummaryStrip(sum) {
    sum = sum || state.warrantSummary || {};
    var filters = [
      { id: "all", label: "Tout", n: sum.total || 0 },
      { id: "open", label: "Ouverts", n: sum.open || 0 },
      { id: "executed", label: "Exécutés", n: sum.executed || 0 },
      { id: "closed", label: "Clôturés", n: sum.closed || 0 },
      { id: "cancelled", label: "Annulés", n: sum.cancelled || 0 },
    ];
    return '<div class="mdt-casier-summary">' +
      '<div class="mdt-casier-stats">' +
        '<div class="mdt-casier-stat"><b>' + (sum.open || 0) + '</b><s>Ouverts</s></div>' +
        '<div class="mdt-casier-stat crime"><b>' + (sum.executed || 0) + '</b><s>Exécutés</s></div>' +
        '<div class="mdt-casier-stat major"><b>' + (sum.closed || 0) + '</b><s>Clôturés</s></div>' +
        '<div class="mdt-casier-stat"><b>' + (sum.total || 0) + '</b><s>Total</s></div>' +
      "</div>" +
      '<div class="mdt-casier-filters">' + filters.map(function (x) {
        return '<button type="button" class="mdt-casier-filter' + (state.warrantFilter === x.id ? " on" : "") + '" data-warrant-filter="' + x.id + '">' +
          esc(x.label) + '<span>' + x.n + "</span></button>";
      }).join("") + "</div></div>";
  }
  function warrantRecordRow(w) {
    var st = warrantStatusOf(w);
    var wt = warrantTypeOf(w);
    var on = String(state.warrantSelectedId) === String(w.id);
    return '<article class="mdt-casier-card warrant' + (st !== "open" ? " sealed" : "") + (on ? " on" : "") + '" data-warrant-open="' + esc(w.id) + '">' +
      '<div class="mdt-casier-card-top">' +
        '<span class="mdt-warrant-tag">' + esc(warrantTypeLabel(wt)) + "</span>" +
        '<span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(warrantStatusLabel(st)) + "</span>" +
      "</div>" +
      '<div class="mdt-casier-card-title">' + esc(w.citizen_name || "Mandat") + "</div>" +
      '<div class="mdt-casier-card-meta">' + esc(w.reason || "—") + "</div>" +
      '<div class="mdt-casier-card-meta">' + esc(w.created_at || "—") + (w.author_name ? " · " + esc(w.author_name) : "") + "</div>" +
      '<div class="mdt-casier-card-actions">' +
        '<button type="button" class="mdt-btn ghost sm" data-warrant-open="' + esc(w.id) + '">Détail</button>' +
        (st === "open" ? '<button type="button" class="mdt-btn ghost sm" data-warrant-status="' + esc(w.id) + '" data-status="executed">Exécuter</button>' : "") +
        (st === "open" ? '<button type="button" class="mdt-btn ghost sm" data-warrant-status="' + esc(w.id) + '" data-status="closed">Clôturer</button>' : "") +
        (st === "open" ? '<button type="button" class="mdt-btn danger sm" data-warrant-status="' + esc(w.id) + '" data-status="cancelled">Annuler</button>' : "") +
      "</div></article>";
  }
  function warrantDetailPanel(w) {
    if (!w) return '<div class="mdt-card mdt-casier-detail mdt-casier-detail-empty"><div class="mdt-empty">Sélectionne un mandat</div></div>';
    var st = warrantStatusOf(w);
    var wt = warrantTypeOf(w);
    return '<div class="mdt-card mdt-casier-detail">' +
      '<div class="mdt-casier-detail-head">' +
        '<div><span class="mdt-warrant-tag">' + esc(warrantTypeLabel(wt)) + '</span> <span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(warrantStatusLabel(st)) + "</span></div>" +
        '<div class="mdt-casier-detail-actions">' +
          (st === "open" ? '<button class="mdt-btn ghost sm" data-warrant-status="' + esc(w.id) + '" data-status="executed">Exécuter</button>' : "") +
          (st === "open" ? '<button class="mdt-btn ghost sm" data-warrant-status="' + esc(w.id) + '" data-status="closed">Clôturer</button>' : "") +
          (st !== "open" ? '<button class="mdt-btn ghost sm" data-warrant-status="' + esc(w.id) + '" data-status="open">Rouvrir</button>' : "") +
          (w.citizen_identifier ? '<button class="mdt-btn sm" data-pick="' + esc(w.citizen_identifier) + '">Citoyen</button>' : "") +
        "</div></div>" +
      '<h2 class="mdt-casier-detail-title">' + esc(w.citizen_name || "Mandat") + "</h2>" +
      '<div class="mdt-kv mdt-casier-kv">' +
        kv("Motif", w.reason || "—") +
        kv("Type", warrantTypeLabel(wt)) +
        kv("Lieu / juridiction", w.location || "—") +
        kv("Émis le", w.created_at || "—") +
        kv("Par", w.author_name || "—") +
        kv("Réf.", "MD-" + (w.id || "—")) +
      "</div>" +
      '<div class="mdt-casier-detail-body"><h4>Instructions</h4><p>' + esc(w.description || "Aucune instruction complémentaire.") + "</p></div>" +
    "</div>";
  }
  function pageWarrants() {
    var list = filteredWarrants(state.warrants || []);
    var selected = (state.warrants || []).find(function (w) { return String(w.id) === String(state.warrantSelectedId); }) || null;
    if (!selected && list.length) { selected = list[0]; state.warrantSelectedId = selected.id; }
    return '<div class="mdt-casier-page">' +
      '<div class="mdt-card mdt-casier-intro">' +
        "<h3>Registre des mandats</h3>" +
        "<p>Suivi des mandats de recherche, d'arrestation et de comparution. Classement alphabétique par citoyen.</p>" +
        warrantSummaryStrip(state.warrantSummary || {}) +
      "</div>" +
      '<div class="mdt-casier-grid">' +
        '<div class="mdt-card mdt-casier-list">' +
          '<div class="mdt-casier-list-head"><h3>Mandats A→Z</h3><span class="c">' + list.length + "</span></div>" +
          '<div class="mdt-dossier-search"><input class="mdt-search" id="q-warrant" placeholder="Rechercher (citoyen, motif…)" value="' + esc(state.warrantQuery || "") + '"/></div>' +
          '<div class="mdt-casier-list-scroll">' +
            (list.length ? list.map(warrantRecordRow).join("") : '<div class="mdt-empty">Aucun mandat pour ce filtre</div>') +
          "</div></div>" +
        warrantDetailPanel(selected) +
      "</div></div>";
  }

  function pageCodePenal() {
    var cp = state.codePenal || { items: [], categories: [], canEdit: false };
    var f = state.codePenalFilter || "all";
    var q = String(state.codePenalQuery || "").trim().toLowerCase();
    var cats = cp.categories || [];
    var items = (cp.items || []).filter(function (it) {
      if (f !== "all" && String(it.category) !== f) return false;
      if (!q) return true;
      return String(it.label || "").toLowerCase().indexOf(q) >= 0 || String(it.category || "").toLowerCase().indexOf(q) >= 0;
    });
    var catLabel = function (id) {
      var c = cats.find(function (x) { return x.id === id; });
      return (c && c.label) || id || "—";
    };
    return '<div class="mdt-casier-page">' +
      '<div class="mdt-card mdt-casier-intro">' +
        "<h3>Code pénal</h3>" +
        "<p>Catalogue des infractions (libellé, catégorie, montant). " +
        (cp.canEdit ? "Tu peux ajouter, modifier ou supprimer les entrées." : "Consultation seule — permission « Éditer le code pénal » requise pour modifier.") +
        "</p>" +
        '<div class="mdt-casier-filters">' +
          '<button type="button" class="mdt-casier-filter' + (f === "all" ? " on" : "") + '" data-codepenal-filter="all">Tout<span>' + (cp.items || []).length + "</span></button>" +
          cats.map(function (c) {
            var n = (cp.items || []).filter(function (it) { return it.category === c.id; }).length;
            return '<button type="button" class="mdt-casier-filter' + (f === c.id ? " on" : "") + '" data-codepenal-filter="' + esc(c.id) + '">' + esc(c.label) + "<span>" + n + "</span></button>";
          }).join("") +
        "</div>" +
        '<div class="mdt-dossier-search" style="padding:8px 0 0"><input class="mdt-search" id="q-codepenal" placeholder="Rechercher une infraction…" value="' + esc(state.codePenalQuery || "") + '"/></div>' +
      "</div>" +
      '<div class="mdt-card mdt-codepenal-list">' +
        (items.length ? items.map(function (it) {
          return '<div class="mdt-codepenal-row">' +
            '<div class="grow"><div class="t">' + esc(it.label || "Infraction") + '</div>' +
              '<div class="s">' + esc(catLabel(it.category)) + " · #" + esc(String(it.id || "")) + "</div></div>" +
            '<div class="mdt-codepenal-amount">' + esc(String(it.amount != null ? it.amount : 0)) + " $</div>" +
            (cp.canEdit
              ? '<button class="mdt-btn ghost sm" data-codepenal-edit="' + esc(it.id) + '">Modifier</button>' +
                '<button class="mdt-btn danger sm" data-codepenal-del="' + esc(it.id) + '">Suppr.</button>'
              : "") +
          "</div>";
        }).join("") : '<div class="mdt-empty">Aucune infraction</div>') +
      "</div></div>";
  }

  function filteredBracelets() {
    var q = String(state.braceletQuery || "").trim().toLowerCase();
    return (state.bracelets || []).filter(function (b) {
      if (!q) return true;
      var hay = ((b.name || nameOf(b) || "") + " " + (b.zone || "") + " " + (b.identifier || "")).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function braceletRowId(b) {
    return String((b && (b.identifier || b.serverId || b.name)) || "");
  }

  function pageBracelets() {
    var list = filteredBracelets();
    if (state.braceletSelectedId && !list.some(function (b) { return braceletRowId(b) === String(state.braceletSelectedId); })) {
      if (list[0]) state.braceletSelectedId = braceletRowId(list[0]);
      else state.braceletSelectedId = null;
    }
    return '<div class="mdt-plans mdt-bracelets">' +
      '<div class="mdt-plans-stage">' +
        '<div class="mdt-plans-map" id="mdt-bracelet-map"></div>' +
        '<div class="mdt-plans-controls">' +
          '<button type="button" class="mdt-plans-ctrl" data-map-zoom="in" title="Zoom +">+</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-zoom="out" title="Zoom −">−</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-recenter title="Ma position">◎</button>' +
          '<button type="button" class="mdt-plans-ctrl" data-map-layers title="Calques">▦</button>' +
        "</div>" +
        '<div class="mdt-plans-zoom-pill" id="mdt-plans-zoom">—</div>' +
        '<div class="mdt-plans-attrib">Suivi bracelets · live</div>' +
      "</div>" +
      '<div class="mdt-plans-drawer">' +
        '<div class="mdt-plans-tabs">' +
          '<button type="button" class="mdt-plans-tab on">Bracelets</button>' +
          '<span class="mdt-plans-tab-count" id="bracelet-count">' + (state.bracelets || []).length + "</span>" +
        "</div>" +
        '<div class="mdt-bracelet-toolbar">' +
          '<button type="button" class="mdt-btn ghost sm' + (state.braceletFollow ? " on" : "") + '" data-bracelet-follow>' +
            (state.braceletFollow ? "Suivi ON" : "Suivi OFF") +
          "</button>" +
          '<button type="button" class="mdt-btn ghost sm" id="btn-bracelet-blips">Blips monde</button>' +
        "</div>" +
        '<p class="mdt-bracelet-hint">Pose via menu métier → Bracelet électronique. Suivi live permanent ici.</p>' +
        '<div class="mdt-plans-search">' +
          '<input class="mdt-search" id="q-bracelet" placeholder="Rechercher un porteur" value="' + esc(state.braceletQuery || "") + '"/>' +
        "</div>" +
        '<div class="mdt-plans-list" id="bracelet-list">' + braceletListHtml(list) + "</div>" +
      "</div>" +
    "</div>";
  }

  function braceletListHtml(list) {
    list = list || filteredBracelets();
    if (!list.length) return '<div class="mdt-empty" style="padding:16px">Aucun bracelet actif</div>';
    return list.map(function (b) {
      var id = braceletRowId(b);
      var on = String(state.braceletSelectedId) === id;
      var online = b.online !== false && isFinite(Number(b.x)) && isFinite(Number(b.y));
      return '<div class="mdt-plans-item' + (on ? " is-mine" : "") + (online ? "" : " is-disabled") + '" data-bracelet-focus="' + esc(id) + '">' +
        '<div class="mdt-plans-pin bracelet"></div>' +
        '<div class="grow"><div class="t">' + esc(b.name || nameOf(b) || "Inconnu") +
          (online ? "" : ' <span class="mdt-badge">Hors ligne</span>') + "</div>" +
          '<div class="s">' + esc(b.zone || (online ? "Position live" : "Dernière position inconnue")) + "</div></div>" +
        '<div class="mdt-bracelet-actions">' +
          (online ? '<button type="button" class="mdt-btn sm ghost" data-bracelet-wp="' + esc(b.x) + '" data-bracelet-wy="' + esc(b.y) + '">GPS</button>' : "") +
          '<button type="button" class="mdt-btn sm danger" data-bracelet-remove="' + esc(id) + '" data-bracelet-sid="' + esc(b.serverId || "") + '" data-bracelet-ident="' + esc(b.identifier || "") + '">Retirer</button>' +
        "</div>" +
      "</div>";
    }).join("");
  }

  function refreshBraceletList() {
    var list = document.getElementById("bracelet-list");
    var count = document.getElementById("bracelet-count");
    if (count) count.textContent = String((state.bracelets || []).length);
    if (list) list.innerHTML = braceletListHtml();
  }

  function braceletMarkerHtml(b) {
    return '<div class="mdt-plans-pin bracelet"></div><span class="mdt-plans-pin-label">' +
      esc(b.name || nameOf(b) || "Bracelet") + "</span>";
  }

  function syncBraceletMarkers() {
    var map = state._alertMap;
    if (!map || !map.markersEl) return;
    if (!state._braceletMarkers) state._braceletMarkers = {};
    var keep = {};
    filteredBracelets().forEach(function (b) {
      var ax = Number(b.x), ay = Number(b.y);
      if (!isFinite(ax) || !isFinite(ay) || b.online === false) return;
      var id = braceletRowId(b);
      keep[id] = true;
      var node = state._braceletMarkers[id];
      if (!node) {
        node = document.createElement("button");
        node.type = "button";
        node.className = "mdt-gmap-marker is-bracelet";
        node.innerHTML = braceletMarkerHtml(b);
        node.title = (b.name || "Bracelet") + " — clic = suivre";
        node.addEventListener("click", function (ev) {
          ev.stopPropagation();
          state.braceletSelectedId = id;
          state.braceletFollow = true;
          focusBraceletOnMap(id);
          refreshBraceletList();
        });
        map.markersEl.appendChild(node);
        state._braceletMarkers[id] = node;
      } else {
        node.innerHTML = braceletMarkerHtml(b);
      }
      node.dataset.x = String(ax);
      node.dataset.y = String(ay);
      node.classList.toggle("is-followed", String(state.braceletSelectedId) === id);
    });
    Object.keys(state._braceletMarkers).forEach(function (id) {
      if (keep[id]) return;
      var node = state._braceletMarkers[id];
      if (node && node.parentNode) node.parentNode.removeChild(node);
      delete state._braceletMarkers[id];
    });
    if (typeof map.layoutMarkers === "function") map.layoutMarkers();
    if (state.braceletFollow && state.braceletSelectedId) {
      focusBraceletOnMap(state.braceletSelectedId, false);
    }
  }

  function focusBraceletOnMap(id, zoomIn) {
    var b = (state.bracelets || []).find(function (x) { return braceletRowId(x) === String(id); });
    if (!b || !isFinite(Number(b.x)) || !isFinite(Number(b.y))) return;
    if (state._alertMap && state._alertMap.centerOn) {
      state._alertMap.centerOn(b.x, b.y, zoomIn !== false);
    }
  }

  function mountBraceletMap() {
    mountGtaMap("mdt-bracelet-map", function () {
      state._braceletMarkers = state._braceletMarkers || {};
      syncBraceletMarkers();
    });
  }

  function casierSeverityOf(r) {
    var raw = (r && (r.severity || (r.data && (r.data.severity || r.data.gravity || r.data.level)))) || "minor";
    var s = String(raw).toLowerCase();
    if (s === "crime" || s === "felony") return "crime";
    if (s === "major" || s.indexOf("majeur") >= 0) return "major";
    return "minor";
  }
  function casierSeverityLabel(sev) {
    if (sev === "crime") return "Crime";
    if (sev === "major") return "Délit majeur";
    return "Délit mineur";
  }
  function casierStatusOf(r) {
    var st = String((r && (r.status || (r.data && r.data.status))) || "active").toLowerCase();
    if (st === "sealed" || st === "expunged") return st;
    return "active";
  }
  function casierStatusLabel(st) {
    if (st === "sealed") return "Scellé";
    if (st === "expunged") return "Effacé";
    return "Actif";
  }
  function recordMatchesQuery(r, q) {
    if (!q) return true;
    var data = (r && r.data) || {};
    var blob = [
      r.title, r.content, r.author_name, r.location, r.charges, r.outcome, r.persons, r.units, r.officers,
      data.description, data.location, data.charges, data.outcome, data.persons, data.units, data.officers,
    ].join(" ").toLowerCase();
    return blob.indexOf(q) >= 0;
  }
  function filteredCasierRecords(list) {
    var f = state.casierFilter || "all";
    var q = String(state.casierQuery || "").trim().toLowerCase();
    return (list || []).filter(function (r) {
      var sev = casierSeverityOf(r);
      var st = casierStatusOf(r);
      if (f === "active" && st !== "active") return false;
      if (f === "sealed" && st !== "sealed" && st !== "expunged") return false;
      if ((f === "minor" || f === "major" || f === "crime") && !(st === "active" && sev === f)) return false;
      return recordMatchesQuery(r, q);
    });
  }
  function casierSummaryStrip(sum) {
    sum = sum || state.casierSummary || {};
    var filters = [
      { id: "all", label: "Tout", n: sum.total || 0 },
      { id: "active", label: "Actifs", n: sum.active || 0 },
      { id: "crime", label: "Crimes", n: sum.crime || 0 },
      { id: "major", label: "Majeurs", n: sum.major || 0 },
      { id: "minor", label: "Mineurs", n: sum.minor || 0 },
      { id: "sealed", label: "Scellés", n: sum.sealed || 0 },
    ];
    return '<div class="mdt-casier-summary">' +
      '<div class="mdt-casier-stats">' +
        '<div class="mdt-casier-stat"><b>' + (sum.active || 0) + '</b><s>Actives</s></div>' +
        '<div class="mdt-casier-stat crime"><b>' + (sum.crime || 0) + '</b><s>Crimes</s></div>' +
        '<div class="mdt-casier-stat major"><b>' + (sum.major || 0) + '</b><s>Majeurs</s></div>' +
        '<div class="mdt-casier-stat minor"><b>' + (sum.minor || 0) + '</b><s>Mineurs</s></div>' +
        '<div class="mdt-casier-stat"><b>' + (sum.jailMonths || 0) + '</b><s>Mois peine</s></div>' +
      "</div>" +
      '<div class="mdt-casier-filters">' + filters.map(function (x) {
        return '<button type="button" class="mdt-casier-filter' + (state.casierFilter === x.id ? " on" : "") + '" data-casier-filter="' + x.id + '">' +
          esc(x.label) + '<span>' + x.n + "</span></button>";
      }).join("") + "</div></div>";
  }
  function casierRecordRow(r) {
    var data = r.data || {};
    var sev = casierSeverityOf(r);
    var st = casierStatusOf(r);
    var jail = Number(r.jail_time != null ? r.jail_time : data.jail_time) || 0;
    var on = String(state.casierSelectedId) === String(r.id);
    return '<article class="mdt-casier-card sev-' + sev + (st !== "active" ? " sealed" : "") + (on ? " on" : "") + '" data-casier-open="' + esc(r.id) + '">' +
      '<div class="mdt-casier-card-top">' +
        '<span class="mdt-casier-sev sev-' + sev + '">' + esc(casierSeverityLabel(sev)) + "</span>" +
        '<span class="mdt-casier-st st-' + st + '">' + esc(casierStatusLabel(st)) + "</span>" +
      "</div>" +
      '<div class="mdt-casier-card-title">' + esc(r.title || data.charges || "Inscription") + "</div>" +
      '<div class="mdt-casier-card-meta">' +
        esc(r.date || r.created_at || "—") +
        (r.author_name ? " · " + esc(r.author_name) : "") +
        (jail > 0 ? " · " + jail + " mois" : "") +
      "</div>" +
      (data.location || r.location ? '<div class="mdt-casier-card-loc">' + esc(data.location || r.location) + "</div>" : "") +
      '<div class="mdt-casier-card-actions">' +
        '<button type="button" class="mdt-btn ghost sm" data-casier-open="' + esc(r.id) + '">Détail</button>' +
        '<button type="button" class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
        (st === "active"
          ? '<button type="button" class="mdt-btn ghost sm" data-casier-status="' + esc(r.id) + '" data-status="sealed">Sceller</button>'
          : '<button type="button" class="mdt-btn ghost sm" data-casier-status="' + esc(r.id) + '" data-status="active">Réactiver</button>') +
        '<button type="button" class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Suppr.</button>' +
      "</div></article>";
  }
  function casierDetailPanel(r) {
    if (!r) {
      return '<div class="mdt-card mdt-casier-detail mdt-casier-detail-empty"><div class="mdt-empty">Sélectionne une inscription pour afficher le détail</div></div>';
    }
    var data = r.data || {};
    var sev = casierSeverityOf(r);
    var st = casierStatusOf(r);
    var jail = Number(r.jail_time != null ? r.jail_time : data.jail_time) || 0;
    var content = r.content || data.description || data.content || "";
    return '<div class="mdt-card mdt-casier-detail">' +
      '<div class="mdt-casier-detail-head">' +
        '<div><span class="mdt-casier-sev sev-' + sev + '">' + esc(casierSeverityLabel(sev)) + '</span> ' +
          '<span class="mdt-casier-st st-' + st + '">' + esc(casierStatusLabel(st)) + "</span></div>" +
        '<div class="mdt-casier-detail-actions">' +
          '<button class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
          (st === "active"
            ? '<button class="mdt-btn ghost sm" data-casier-status="' + esc(r.id) + '" data-status="sealed">Sceller</button>'
            : '<button class="mdt-btn ghost sm" data-casier-status="' + esc(r.id) + '" data-status="active">Réactiver</button>') +
          '<button class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Supprimer</button>' +
        "</div>" +
      "</div>" +
      '<h2 class="mdt-casier-detail-title">' + esc(r.title || "Inscription") + "</h2>" +
      '<div class="mdt-kv mdt-casier-kv">' +
        kv("Date", r.date || r.created_at || "—") +
        kv("Lieu", data.location || r.location || "—") +
        kv("Peine", jail > 0 ? jail + " mois" : "—") +
        kv("Rédacteur", r.author_name || data.officers || "—") +
        kv("Charges", data.charges || r.charges || "—") +
        kv("Réf.", "CJ-" + (r.id || "—")) +
      "</div>" +
      '<div class="mdt-casier-detail-body"><h4>Faits</h4><p>' + esc(content || "Aucun détail rédigé.") + "</p></div>" +
    "</div>";
  }
  function pageCasier() {
    if (!state.selected) {
      var sorted = sortAlpha(state.citizens || [], function (c) { return nameOf(c); });
      return '<div class="mdt-casier-page">' +
        '<div class="mdt-card mdt-casier-intro">' +
          "<h3>Casier judiciaire</h3>" +
          "<p>Recherche un citoyen pour consulter ou enrichir son casier : gravité, peines, scellés et historique.</p>" +
          '<input class="mdt-search" id="q-cit" placeholder="Nom, prénom, téléphone…" value="' + esc(state.citizenQuery) + '"/>' +
        "</div>" +
        '<div class="mdt-card mdt-casier-picklist">' +
          '<div class="mdt-casier-pick-head"><h3>Citoyens</h3><span class="c">' + sorted.length + "</span></div>" +
          '<div class="mdt-casier-pick-scroll">' +
            (sorted.length ? sorted.map(function (c) {
              var photo = c.photo || c.mugshot || "";
              return '<button type="button" class="mdt-casier-pick" data-pick="' + esc(c.identifier || "") + '">' +
                (photo ? '<img class="mdt-casier-pick-av" src="' + esc(photo) + '" alt=""/>' : '<span class="mdt-casier-pick-av empty">' + esc(initials(nameOf(c))) + "</span>") +
                '<span class="mdt-casier-pick-body"><b>' + esc(nameOf(c)) + "</b><s>" + esc(c.dateofbirth || c.dob || "—") +
                  (c.phone || c.phone_number ? " · " + esc(c.phone || c.phone_number) : "") +
                "</s></span></button>";
            }).join("") : '<div class="mdt-empty">Aucun citoyen</div>') +
          "</div></div></div>";
    }

    var c = state.selected;
    var photo = c.photo || c.mugshot || "";
    var sum = state.casierSummary || {};
    var list = filteredCasierRecords(state.records || []);
    var selectedRec = (state.records || []).find(function (r) { return String(r.id) === String(state.casierSelectedId); }) || null;
    if (!selectedRec && list.length) {
      selectedRec = list[0];
      state.casierSelectedId = selectedRec.id;
    }

    return '<div class="mdt-casier-page">' +
      '<div class="mdt-card mdt-casier-hero">' +
        (photo ? '<img class="mdt-mug" src="' + esc(photo) + '" alt=""/>' : '<div class="mdt-mug mdt-mug-empty">' + esc(initials(nameOf(c))) + "</div>") +
        '<div class="mdt-casier-hero-main">' +
          '<div class="mdt-casier-hero-top">' +
            '<div><div class="mdt-profile-name">' + esc(nameOf(c)) + '</div>' +
              '<div class="mdt-casier-hero-sub">' + esc(c.dateofbirth || c.dob || "—") +
                (c.phone || c.phone_number ? " · " + esc(c.phone || c.phone_number) : "") +
              "</div></div>" +
            '<div class="mdt-casier-hero-actions">' +
              '<button class="mdt-btn ghost sm" data-clear-sel>Changer</button>' +
              '<button class="mdt-btn sm" data-open-form="criminal_record">+ Inscription</button>' +
            "</div>" +
          "</div>" +
          casierSummaryStrip(sum) +
        "</div>" +
      "</div>" +
      '<div class="mdt-casier-grid">' +
        '<div class="mdt-card mdt-casier-list">' +
          '<div class="mdt-casier-list-head"><h3>Inscriptions</h3><span class="c">' + list.length + "</span></div>" +
          '<div class="mdt-dossier-search"><input class="mdt-search" id="q-casier" placeholder="Rechercher dans le casier…" value="' + esc(state.casierQuery || "") + '"/></div>' +
          '<div class="mdt-casier-list-scroll">' +
            (list.length ? list.map(casierRecordRow).join("") : '<div class="mdt-empty">Aucune inscription pour ce filtre</div>') +
          "</div>" +
        "</div>" +
        casierDetailPanel(selectedRec) +
      "</div></div>";
  }

  function intervPriorityOf(r) {
    var raw = (r && (r.priority || (r.data && r.data.priority))) || "normal";
    var s = String(raw).toLowerCase();
    if (s === "high" || s === "urgent" || s === "haute") return "high";
    if (s === "low" || s === "basse") return "low";
    return "normal";
  }
  function intervPriorityLabel(p) {
    if (p === "high") return "Urgent";
    if (p === "low") return "Basse";
    return "Normale";
  }
  function intervCategoryOf(r) {
    var raw = (r && (r.category || (r.data && (r.data.category || r.data.type)))) || "call";
    var s = String(raw).toLowerCase();
    if (s === "backup" || s === "renfort") return "backup";
    if (s === "traffic" || s === "circulation") return "traffic";
    if (s === "patrol" || s === "patrouille") return "patrol";
    if (s === "other" || s === "autre") return "other";
    return "call";
  }
  function intervCategoryLabel(c) {
    return ({ call: "Appel", backup: "Renfort", traffic: "Circulation", patrol: "Patrouille", other: "Autre" })[c] || "Appel";
  }
  function intervStatusOf(r) {
    var st = String((r && (r.status || (r.data && r.data.status))) || "open").toLowerCase();
    if (st === "closed" || st === "archived") return st;
    return "open";
  }
  function intervStatusLabel(st) {
    if (st === "closed") return "Clôturé";
    if (st === "archived") return "Archivé";
    return "Ouvert";
  }
  function filteredIntervRecords(list) {
    var f = state.intervFilter || "all";
    var q = String(state.intervQuery || "").trim().toLowerCase();
    return (list || []).filter(function (r) {
      var st = intervStatusOf(r);
      var pr = intervPriorityOf(r);
      var cat = intervCategoryOf(r);
      if (f === "open" && st !== "open") return false;
      if (f === "closed" && st !== "closed") return false;
      if (f === "archived" && st !== "archived") return false;
      if (f === "high" || f === "normal" || f === "low") {
        if (pr !== f) return false;
      }
      if (f === "call" || f === "backup" || f === "traffic" || f === "patrol" || f === "other") {
        if (cat !== f) return false;
      }
      return recordMatchesQuery(r, q);
    });
  }
  function intervSummaryStrip(sum) {
    sum = sum || state.intervSummary || {};
    var filters = [
      { id: "all", label: "Tout", n: sum.total || 0 },
      { id: "open", label: "Ouverts", n: sum.open || 0 },
      { id: "closed", label: "Clôturés", n: sum.closed || 0 },
      { id: "high", label: "Urgents", n: sum.high || 0 },
      { id: "archived", label: "Archivés", n: sum.archived || 0 },
    ];
    return '<div class="mdt-casier-summary">' +
      '<div class="mdt-casier-stats mdt-interv-stats">' +
        '<div class="mdt-casier-stat"><b>' + (sum.open || 0) + '</b><s>Ouverts</s></div>' +
        '<div class="mdt-casier-stat crime"><b>' + (sum.high || 0) + '</b><s>Urgents</s></div>' +
        '<div class="mdt-casier-stat major"><b>' + (sum.closed || 0) + '</b><s>Clôturés</s></div>' +
        '<div class="mdt-casier-stat minor"><b>' + (sum.normal || 0) + '</b><s>Normaux</s></div>' +
        '<div class="mdt-casier-stat"><b>' + (sum.total || 0) + '</b><s>Total</s></div>' +
      "</div>" +
      '<div class="mdt-casier-filters">' + filters.map(function (x) {
        return '<button type="button" class="mdt-casier-filter' + (state.intervFilter === x.id ? " on" : "") + '" data-interv-filter="' + x.id + '">' +
          esc(x.label) + '<span>' + x.n + "</span></button>";
      }).join("") + "</div></div>";
  }
  function intervRecordRow(r) {
    var data = r.data || {};
    var pr = intervPriorityOf(r);
    var st = intervStatusOf(r);
    var cat = intervCategoryOf(r);
    var on = String(state.intervSelectedId) === String(r.id);
    return '<article class="mdt-casier-card interv pri-' + pr + (st !== "open" ? " sealed" : "") + (on ? " on" : "") + '" data-interv-open="' + esc(r.id) + '">' +
      '<div class="mdt-casier-card-top">' +
        '<span class="mdt-interv-pri pri-' + pr + '">' + esc(intervPriorityLabel(pr)) + "</span>" +
        '<span class="mdt-interv-cat">' + esc(intervCategoryLabel(cat)) + "</span>" +
        '<span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(intervStatusLabel(st)) + "</span>" +
      "</div>" +
      '<div class="mdt-casier-card-title">' + esc(r.title || "Rapport d'intervention") + "</div>" +
      '<div class="mdt-casier-card-meta">' +
        esc(r.date || r.created_at || "—") +
        (r.author_name ? " · " + esc(r.author_name) : "") +
      "</div>" +
      (data.location || r.location ? '<div class="mdt-casier-card-loc">' + esc(data.location || r.location) + "</div>" : "") +
      '<div class="mdt-casier-card-actions">' +
        '<button type="button" class="mdt-btn ghost sm" data-interv-open="' + esc(r.id) + '">Détail</button>' +
        '<button type="button" class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
        (st === "open"
          ? '<button type="button" class="mdt-btn ghost sm" data-interv-status="' + esc(r.id) + '" data-status="closed">Clôturer</button>'
          : '<button type="button" class="mdt-btn ghost sm" data-interv-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
        '<button type="button" class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Suppr.</button>' +
      "</div></article>";
  }
  function intervDetailPanel(r) {
    if (!r) {
      return '<div class="mdt-card mdt-casier-detail mdt-casier-detail-empty"><div class="mdt-empty">Sélectionne un rapport pour afficher le détail</div></div>';
    }
    var data = r.data || {};
    var pr = intervPriorityOf(r);
    var st = intervStatusOf(r);
    var cat = intervCategoryOf(r);
    var content = r.content || data.description || data.content || "";
    return '<div class="mdt-card mdt-casier-detail">' +
      '<div class="mdt-casier-detail-head">' +
        '<div><span class="mdt-interv-pri pri-' + pr + '">' + esc(intervPriorityLabel(pr)) + '</span> ' +
          '<span class="mdt-interv-cat">' + esc(intervCategoryLabel(cat)) + '</span> ' +
          '<span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(intervStatusLabel(st)) + "</span></div>" +
        '<div class="mdt-casier-detail-actions">' +
          '<button class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
          (st === "open"
            ? '<button class="mdt-btn ghost sm" data-interv-status="' + esc(r.id) + '" data-status="closed">Clôturer</button>'
            : '<button class="mdt-btn ghost sm" data-interv-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
          (st !== "archived"
            ? '<button class="mdt-btn ghost sm" data-interv-status="' + esc(r.id) + '" data-status="archived">Archiver</button>'
            : "") +
          '<button class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Supprimer</button>' +
        "</div>" +
      "</div>" +
      '<h2 class="mdt-casier-detail-title">' + esc(r.title || "Rapport d'intervention") + "</h2>" +
      '<div class="mdt-kv mdt-casier-kv">' +
        kv("Date", r.date || r.created_at || "—") +
        kv("Lieu", data.location || r.location || "—") +
        kv("Unités", data.units || r.units || "—") +
        kv("Agents", r.author_name || data.officers || r.officers || "—") +
        kv("Personnes", data.persons || r.persons || "—") +
        kv("Réf.", "RI-" + (r.id || "—")) +
      "</div>" +
      '<div class="mdt-casier-detail-body"><h4>Compte-rendu</h4><p>' + esc(content || "Aucun détail rédigé.") + "</p></div>" +
      (data.outcome || r.outcome
        ? '<div class="mdt-casier-detail-body"><h4>Issue / suite</h4><p>' + esc(data.outcome || r.outcome) + "</p></div>"
        : "") +
    "</div>";
  }
  function pageIntervention() {
    if (!state.selected) {
      var sorted = sortAlpha(state.citizens || [], function (c) { return nameOf(c); });
      return '<div class="mdt-casier-page">' +
        '<div class="mdt-card mdt-casier-intro">' +
          "<h3>Rapports d'intervention</h3>" +
          "<p>Recherche un citoyen pour consulter ou rédiger ses rapports d'intervention : priorité, catégorie, statut et historique.</p>" +
          '<input class="mdt-search" id="q-cit" placeholder="Nom, prénom, téléphone…" value="' + esc(state.citizenQuery) + '"/>' +
        "</div>" +
        '<div class="mdt-card mdt-casier-picklist">' +
          '<div class="mdt-casier-pick-head"><h3>Citoyens</h3><span class="c">' + sorted.length + "</span></div>" +
          '<div class="mdt-casier-pick-scroll">' +
            (sorted.length ? sorted.map(function (c) {
              var photo = c.photo || c.mugshot || "";
              return '<button type="button" class="mdt-casier-pick" data-pick="' + esc(c.identifier || "") + '">' +
                (photo ? '<img class="mdt-casier-pick-av" src="' + esc(photo) + '" alt=""/>' : '<span class="mdt-casier-pick-av empty">' + esc(initials(nameOf(c))) + "</span>") +
                '<span class="mdt-casier-pick-body"><b>' + esc(nameOf(c)) + "</b><s>" + esc(c.dateofbirth || c.dob || "—") +
                  (c.phone || c.phone_number ? " · " + esc(c.phone || c.phone_number) : "") +
                "</s></span></button>";
            }).join("") : '<div class="mdt-empty">Aucun citoyen</div>') +
          "</div></div></div>";
    }

    var c = state.selected;
    var photo = c.photo || c.mugshot || "";
    var sum = state.intervSummary || {};
    var list = filteredIntervRecords(state.records || []);
    var selectedRec = (state.records || []).find(function (r) { return String(r.id) === String(state.intervSelectedId); }) || null;
    if (!selectedRec && list.length) {
      selectedRec = list[0];
      state.intervSelectedId = selectedRec.id;
    }

    return '<div class="mdt-casier-page">' +
      '<div class="mdt-card mdt-casier-hero">' +
        (photo ? '<img class="mdt-mug" src="' + esc(photo) + '" alt=""/>' : '<div class="mdt-mug mdt-mug-empty">' + esc(initials(nameOf(c))) + "</div>") +
        '<div class="mdt-casier-hero-main">' +
          '<div class="mdt-casier-hero-top">' +
            '<div><div class="mdt-profile-name">' + esc(nameOf(c)) + '</div>' +
              '<div class="mdt-casier-hero-sub">' + esc(c.dateofbirth || c.dob || "—") +
                (c.phone || c.phone_number ? " · " + esc(c.phone || c.phone_number) : "") +
              "</div></div>" +
            '<div class="mdt-casier-hero-actions">' +
              '<button class="mdt-btn ghost sm" data-clear-sel>Changer</button>' +
              '<button class="mdt-btn sm" data-open-form="intervention_report">+ Rapport</button>' +
            "</div>" +
          "</div>" +
          intervSummaryStrip(sum) +
        "</div>" +
      "</div>" +
      '<div class="mdt-casier-grid">' +
        '<div class="mdt-card mdt-casier-list">' +
          '<div class="mdt-casier-list-head"><h3>Rapports</h3><span class="c">' + list.length + "</span></div>" +
          '<div class="mdt-dossier-search"><input class="mdt-search" id="q-interv" placeholder="Rechercher dans les rapports…" value="' + esc(state.intervQuery || "") + '"/></div>' +
          '<div class="mdt-casier-list-scroll">' +
            (list.length ? list.map(intervRecordRow).join("") : '<div class="mdt-empty">Aucun rapport pour ce filtre</div>') +
          "</div>" +
        "</div>" +
        intervDetailPanel(selectedRec) +
      "</div></div>";
  }

  function dossierCitizenPick(title, lead) {
    var sorted = sortAlpha(state.citizens || [], function (c) { return nameOf(c); });
    return '<div class="mdt-casier-page">' +
      '<div class="mdt-card mdt-casier-intro">' +
        "<h3>" + esc(title) + "</h3>" +
        "<p>" + esc(lead) + "</p>" +
        '<input class="mdt-search" id="q-cit" placeholder="Nom, prénom, téléphone…" value="' + esc(state.citizenQuery) + '"/>' +
      "</div>" +
      '<div class="mdt-card mdt-casier-picklist">' +
        '<div class="mdt-casier-pick-head"><h3>Citoyens</h3><span class="c">' + sorted.length + "</span></div>" +
        '<div class="mdt-casier-pick-scroll">' +
          (sorted.length ? sorted.map(function (c) {
            var photo = c.photo || c.mugshot || "";
            return '<button type="button" class="mdt-casier-pick" data-pick="' + esc(c.identifier || "") + '">' +
              (photo ? '<img class="mdt-casier-pick-av" src="' + esc(photo) + '" alt=""/>' : '<span class="mdt-casier-pick-av empty">' + esc(initials(nameOf(c))) + "</span>") +
              '<span class="mdt-casier-pick-body"><b>' + esc(nameOf(c)) + "</b><s>" + esc(c.dateofbirth || c.dob || "—") +
                (c.phone || c.phone_number ? " · " + esc(c.phone || c.phone_number) : "") +
              "</s></span></button>";
          }).join("") : '<div class="mdt-empty">Aucun citoyen</div>') +
        "</div></div></div>";
  }
  function dossierHero(c, openFormType, btnLabel, summaryHtml) {
    var photo = c.photo || c.mugshot || "";
    return '<div class="mdt-card mdt-casier-hero">' +
      (photo ? '<img class="mdt-mug" src="' + esc(photo) + '" alt=""/>' : '<div class="mdt-mug mdt-mug-empty">' + esc(initials(nameOf(c))) + "</div>") +
      '<div class="mdt-casier-hero-main">' +
        '<div class="mdt-casier-hero-top">' +
          '<div><div class="mdt-profile-name">' + esc(nameOf(c)) + '</div>' +
            '<div class="mdt-casier-hero-sub">' + esc(c.dateofbirth || c.dob || "—") +
              (c.phone || c.phone_number ? " · " + esc(c.phone || c.phone_number) : "") +
            "</div></div>" +
          '<div class="mdt-casier-hero-actions">' +
            '<button class="mdt-btn ghost sm" data-clear-sel>Changer</button>' +
            '<button class="mdt-btn sm" data-open-form="' + openFormType + '">' + esc(btnLabel) + "</button>" +
          "</div>" +
        "</div>" +
        summaryHtml +
      "</div></div>";
  }

  function arrestStatusOf(r) {
    var st = String((r && (r.status || (r.data && r.data.status))) || "open").toLowerCase();
    if (st === "closed" || st === "archived") return st;
    return "open";
  }
  function arrestStatusLabel(st) {
    if (st === "closed") return "Clôturé";
    if (st === "archived") return "Archivé";
    return "Ouvert";
  }
  function filteredArrestRecords(list) {
    var f = state.arrestFilter || "all";
    var q = String(state.arrestQuery || "").trim().toLowerCase();
    return (list || []).filter(function (r) {
      var st = arrestStatusOf(r);
      if (f === "open" && st !== "open") return false;
      if (f === "closed" && st !== "closed") return false;
      if (f === "archived" && st !== "archived") return false;
      return recordMatchesQuery(r, q);
    });
  }
  function arrestSummaryStrip(sum) {
    sum = sum || state.arrestSummary || {};
    var filters = [
      { id: "all", label: "Tout", n: sum.total || 0 },
      { id: "open", label: "Ouverts", n: sum.open || 0 },
      { id: "closed", label: "Clôturés", n: sum.closed || 0 },
      { id: "archived", label: "Archivés", n: sum.archived || 0 },
    ];
    return '<div class="mdt-casier-summary">' +
      '<div class="mdt-casier-stats">' +
        '<div class="mdt-casier-stat"><b>' + (sum.open || 0) + '</b><s>Ouverts</s></div>' +
        '<div class="mdt-casier-stat crime"><b>' + (sum.closed || 0) + '</b><s>Clôturés</s></div>' +
        '<div class="mdt-casier-stat major"><b>' + (sum.jailMonths || 0) + '</b><s>Mois</s></div>' +
        '<div class="mdt-casier-stat"><b>' + (sum.total || 0) + '</b><s>Total</s></div>' +
      "</div>" +
      '<div class="mdt-casier-filters">' + filters.map(function (x) {
        return '<button type="button" class="mdt-casier-filter' + (state.arrestFilter === x.id ? " on" : "") + '" data-arrest-filter="' + x.id + '">' +
          esc(x.label) + '<span>' + x.n + "</span></button>";
      }).join("") + "</div></div>";
  }
  function arrestRecordRow(r) {
    var data = r.data || {};
    var st = arrestStatusOf(r);
    var jail = Number(r.jail_time != null ? r.jail_time : data.jail_time) || 0;
    var on = String(state.arrestSelectedId) === String(r.id);
    return '<article class="mdt-casier-card arrest' + (st !== "open" ? " sealed" : "") + (on ? " on" : "") + '" data-arrest-open="' + esc(r.id) + '">' +
      '<div class="mdt-casier-card-top">' +
        '<span class="mdt-arrest-tag">Arrestation</span>' +
        '<span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(arrestStatusLabel(st)) + "</span>" +
      "</div>" +
      '<div class="mdt-casier-card-title">' + esc(r.title || data.charges || "Rapport d'arrestation") + "</div>" +
      '<div class="mdt-casier-card-meta">' +
        esc(r.date || r.created_at || "—") +
        (r.author_name ? " · " + esc(r.author_name) : "") +
        (jail > 0 ? " · " + jail + " mois" : "") +
      "</div>" +
      (data.location || r.location ? '<div class="mdt-casier-card-loc">' + esc(data.location || r.location) + "</div>" : "") +
      '<div class="mdt-casier-card-actions">' +
        '<button type="button" class="mdt-btn ghost sm" data-arrest-open="' + esc(r.id) + '">Détail</button>' +
        '<button type="button" class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
        (st === "open"
          ? '<button type="button" class="mdt-btn ghost sm" data-arrest-status="' + esc(r.id) + '" data-status="closed">Clôturer</button>'
          : '<button type="button" class="mdt-btn ghost sm" data-arrest-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
        '<button type="button" class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Suppr.</button>' +
      "</div></article>";
  }
  function arrestDetailPanel(r) {
    if (!r) return '<div class="mdt-card mdt-casier-detail mdt-casier-detail-empty"><div class="mdt-empty">Sélectionne un rapport pour afficher le détail</div></div>';
    var data = r.data || {};
    var st = arrestStatusOf(r);
    var jail = Number(r.jail_time != null ? r.jail_time : data.jail_time) || 0;
    var content = r.content || data.description || "";
    return '<div class="mdt-card mdt-casier-detail">' +
      '<div class="mdt-casier-detail-head">' +
        '<div><span class="mdt-arrest-tag">Arrestation</span> <span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(arrestStatusLabel(st)) + "</span></div>" +
        '<div class="mdt-casier-detail-actions">' +
          '<button class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
          (st === "open"
            ? '<button class="mdt-btn ghost sm" data-arrest-status="' + esc(r.id) + '" data-status="closed">Clôturer</button>'
            : '<button class="mdt-btn ghost sm" data-arrest-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
          (st !== "archived" ? '<button class="mdt-btn ghost sm" data-arrest-status="' + esc(r.id) + '" data-status="archived">Archiver</button>' : "") +
          '<button class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Supprimer</button>' +
        "</div></div>" +
      '<h2 class="mdt-casier-detail-title">' + esc(r.title || "Rapport d'arrestation") + "</h2>" +
      '<div class="mdt-kv mdt-casier-kv">' +
        kv("Date", r.date || r.created_at || "—") +
        kv("Lieu", data.location || r.location || "—") +
        kv("Peine / GAV", jail > 0 ? jail + " mois" : "—") +
        kv("Charges", data.charges || r.charges || "—") +
        kv("Témoins", data.witnesses || r.witnesses || "—") +
        kv("Réf.", "RA-" + (r.id || "—")) +
      "</div>" +
      '<div class="mdt-casier-detail-body"><h4>Compte-rendu</h4><p>' + esc(content || "Aucun détail rédigé.") + "</p></div>" +
    "</div>";
  }
  function pageArrest() {
    if (!state.selected) {
      return dossierCitizenPick("Rapports d'arrestation", "Recherche un citoyen pour consulter ou rédiger ses rapports d'arrestation.");
    }
    var list = filteredArrestRecords(state.records || []);
    var selectedRec = (state.records || []).find(function (r) { return String(r.id) === String(state.arrestSelectedId); }) || null;
    if (!selectedRec && list.length) { selectedRec = list[0]; state.arrestSelectedId = selectedRec.id; }
    return '<div class="mdt-casier-page">' +
      dossierHero(state.selected, "arrest_report", "+ Rapport", arrestSummaryStrip(state.arrestSummary || {})) +
      '<div class="mdt-casier-grid">' +
        '<div class="mdt-card mdt-casier-list">' +
          '<div class="mdt-casier-list-head"><h3>Rapports</h3><span class="c">' + list.length + "</span></div>" +
          '<div class="mdt-dossier-search"><input class="mdt-search" id="q-arrest" placeholder="Rechercher dans les arrestations…" value="' + esc(state.arrestQuery || "") + '"/></div>' +
          '<div class="mdt-casier-list-scroll">' +
            (list.length ? list.map(arrestRecordRow).join("") : '<div class="mdt-empty">Aucun rapport pour ce filtre</div>') +
          "</div></div>" +
        arrestDetailPanel(selectedRec) +
      "</div></div>";
  }

  function complaintStatusOf(r) {
    var st = String((r && (r.status || (r.data && r.data.status))) || "open").toLowerCase();
    if (st === "closed" || st === "archived" || st === "rejected") return st;
    return "open";
  }
  function complaintStatusLabel(st) {
    if (st === "closed") return "Classée";
    if (st === "archived") return "Archivée";
    if (st === "rejected") return "Rejetée";
    return "Ouverte";
  }
  function complaintPlaintiff(r) {
    return (r && (r.plaintiffs || (r.data && (r.data.plaintiffs || r.data.plaintiff)))) || "";
  }
  function filteredComplaintRecords(list) {
    var f = state.complaintFilter || "all";
    var q = String(state.complaintQuery || "").trim().toLowerCase();
    var out = (list || []).filter(function (r) {
      var st = complaintStatusOf(r);
      if (f === "open" && st !== "open") return false;
      if (f === "closed" && st !== "closed") return false;
      if (f === "archived" && st !== "archived") return false;
      if (f === "rejected" && st !== "rejected") return false;
      var plaintiff = complaintPlaintiff(r);
      if (q) {
        var blob = [r.title, r.content, plaintiff, r.author_name, r.location, (r.data && r.data.description) || ""].join(" ").toLowerCase();
        if (blob.indexOf(q) < 0) return false;
      }
      return true;
    });
    out.sort(function (a, b) {
      var pa = String(complaintPlaintiff(a) || a.title || "").localeCompare(String(complaintPlaintiff(b) || b.title || ""), "fr", { sensitivity: "base" });
      if (pa !== 0) return pa;
      return String(a.title || "").localeCompare(String(b.title || ""), "fr", { sensitivity: "base" });
    });
    return out;
  }
  function complaintSummaryStrip(sum) {
    sum = sum || state.complaintSummary || {};
    var filters = [
      { id: "all", label: "Tout", n: sum.total || 0 },
      { id: "open", label: "Ouvertes", n: sum.open || 0 },
      { id: "closed", label: "Classées", n: sum.closed || 0 },
      { id: "rejected", label: "Rejetées", n: sum.rejected || 0 },
      { id: "archived", label: "Archivées", n: sum.archived || 0 },
    ];
    return '<div class="mdt-casier-summary">' +
      '<div class="mdt-casier-stats">' +
        '<div class="mdt-casier-stat"><b>' + (sum.open || 0) + '</b><s>Ouvertes</s></div>' +
        '<div class="mdt-casier-stat major"><b>' + (sum.closed || 0) + '</b><s>Classées</s></div>' +
        '<div class="mdt-casier-stat crime"><b>' + (sum.rejected || 0) + '</b><s>Rejetées</s></div>' +
        '<div class="mdt-casier-stat"><b>' + (sum.total || 0) + '</b><s>Total</s></div>' +
      "</div>" +
      '<div class="mdt-casier-filters">' + filters.map(function (x) {
        return '<button type="button" class="mdt-casier-filter' + (state.complaintFilter === x.id ? " on" : "") + '" data-complaint-filter="' + x.id + '">' +
          esc(x.label) + '<span>' + x.n + "</span></button>";
      }).join("") + "</div>" +
      '<div class="mdt-complaint-alpha-hint">Classement alphabétique par plaignant</div>' +
    "</div>";
  }
  function complaintRecordRow(r) {
    var data = r.data || {};
    var st = complaintStatusOf(r);
    var plaintiff = complaintPlaintiff(r) || "—";
    var on = String(state.complaintSelectedId) === String(r.id);
    return '<article class="mdt-casier-card complaint' + (st !== "open" ? " sealed" : "") + (on ? " on" : "") + '" data-complaint-open="' + esc(r.id) + '">' +
      '<div class="mdt-casier-card-top">' +
        '<span class="mdt-complaint-tag">Plainte</span>' +
        '<span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(complaintStatusLabel(st)) + "</span>" +
      "</div>" +
      '<div class="mdt-complaint-plaintiff">' + esc(plaintiff) + "</div>" +
      '<div class="mdt-casier-card-title">' + esc(r.title || "Plainte") + "</div>" +
      '<div class="mdt-casier-card-meta">' +
        esc(r.date || r.created_at || "—") +
        (r.author_name ? " · " + esc(r.author_name) : "") +
      "</div>" +
      (data.location || r.location ? '<div class="mdt-casier-card-loc">' + esc(data.location || r.location) + "</div>" : "") +
      '<div class="mdt-casier-card-actions">' +
        '<button type="button" class="mdt-btn ghost sm" data-complaint-open="' + esc(r.id) + '">Détail</button>' +
        '<button type="button" class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
        (st === "open"
          ? '<button type="button" class="mdt-btn ghost sm" data-complaint-status="' + esc(r.id) + '" data-status="closed">Classer</button>'
          : '<button type="button" class="mdt-btn ghost sm" data-complaint-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
        '<button type="button" class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Suppr.</button>' +
      "</div></article>";
  }
  function complaintDetailPanel(r) {
    if (!r) return '<div class="mdt-card mdt-casier-detail mdt-casier-detail-empty"><div class="mdt-empty">Sélectionne une plainte pour afficher le détail</div></div>';
    var data = r.data || {};
    var st = complaintStatusOf(r);
    var content = r.content || data.description || "";
    return '<div class="mdt-card mdt-casier-detail">' +
      '<div class="mdt-casier-detail-head">' +
        '<div><span class="mdt-complaint-tag">Plainte</span> <span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(complaintStatusLabel(st)) + "</span></div>" +
        '<div class="mdt-casier-detail-actions">' +
          '<button class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
          (st === "open"
            ? '<button class="mdt-btn ghost sm" data-complaint-status="' + esc(r.id) + '" data-status="closed">Classer</button><button class="mdt-btn ghost sm" data-complaint-status="' + esc(r.id) + '" data-status="rejected">Rejeter</button>'
            : '<button class="mdt-btn ghost sm" data-complaint-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
          (st !== "archived" ? '<button class="mdt-btn ghost sm" data-complaint-status="' + esc(r.id) + '" data-status="archived">Archiver</button>' : "") +
          '<button class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Supprimer</button>' +
        "</div></div>" +
      '<h2 class="mdt-casier-detail-title">' + esc(r.title || "Plainte") + "</h2>" +
      '<div class="mdt-kv mdt-casier-kv">' +
        kv("Plaignant(s)", complaintPlaintiff(r) || "—") +
        kv("Date", r.date || r.created_at || "—") +
        kv("Lieu", data.location || r.location || "—") +
        kv("Témoins", data.witnesses || r.witnesses || "—") +
        kv("Officier", r.author_name || data.officers || "—") +
        kv("Réf.", "PL-" + (r.id || "—")) +
      "</div>" +
      '<div class="mdt-casier-detail-body"><h4>Déclaration</h4><p>' + esc(content || "Aucun détail rédigé.") + "</p></div>" +
    "</div>";
  }
  function pageComplaints() {
    if (!state.selected) {
      return dossierCitizenPick("Registre de plaintes", "Recherche un citoyen pour consulter ou déposer une plainte. Les plaintes sont classées par ordre alphabétique du plaignant.");
    }
    var list = filteredComplaintRecords(state.records || []);
    var selectedRec = (state.records || []).find(function (r) { return String(r.id) === String(state.complaintSelectedId); }) || null;
    if (!selectedRec && list.length) { selectedRec = list[0]; state.complaintSelectedId = selectedRec.id; }
    return '<div class="mdt-casier-page">' +
      dossierHero(state.selected, "complaint", "+ Plainte", complaintSummaryStrip(state.complaintSummary || {})) +
      '<div class="mdt-casier-grid">' +
        '<div class="mdt-card mdt-casier-list">' +
          '<div class="mdt-casier-list-head"><h3>Plaintes A→Z</h3><span class="c">' + list.length + "</span></div>" +
          '<div class="mdt-dossier-search"><input class="mdt-search" id="q-complaint" placeholder="Rechercher (plaignant, objet…)" value="' + esc(state.complaintQuery || "") + '"/></div>' +
          '<div class="mdt-casier-list-scroll">' +
            (list.length ? list.map(complaintRecordRow).join("") : '<div class="mdt-empty">Aucune plainte pour ce filtre</div>') +
          "</div></div>" +
        complaintDetailPanel(selectedRec) +
      "</div></div>";
  }

  function depositionStatusOf(r) {
    var st = String((r && (r.status || (r.data && r.data.status))) || "open").toLowerCase();
    if (st === "closed" || st === "archived") return st;
    return "open";
  }
  function depositionStatusLabel(st) {
    if (st === "closed") return "Clôturée";
    if (st === "archived") return "Archivée";
    return "Ouverte";
  }
  function filteredDepositionRecords(list) {
    var f = state.depositionFilter || "all";
    var q = String(state.depositionQuery || "").trim().toLowerCase();
    return (list || []).filter(function (r) {
      var st = depositionStatusOf(r);
      if (f === "open" && st !== "open") return false;
      if (f === "closed" && st !== "closed") return false;
      if (f === "archived" && st !== "archived") return false;
      return recordMatchesQuery(r, q);
    });
  }
  function depositionSummaryStrip(sum) {
    sum = sum || state.depositionSummary || {};
    var filters = [
      { id: "all", label: "Tout", n: sum.total || 0 },
      { id: "open", label: "Ouvertes", n: sum.open || 0 },
      { id: "closed", label: "Clôturées", n: sum.closed || 0 },
      { id: "archived", label: "Archivées", n: sum.archived || 0 },
    ];
    return '<div class="mdt-casier-summary">' +
      '<div class="mdt-casier-stats">' +
        '<div class="mdt-casier-stat"><b>' + (sum.open || 0) + '</b><s>Ouvertes</s></div>' +
        '<div class="mdt-casier-stat major"><b>' + (sum.closed || 0) + '</b><s>Clôturées</s></div>' +
        '<div class="mdt-casier-stat"><b>' + (sum.total || 0) + '</b><s>Total</s></div>' +
      "</div>" +
      '<div class="mdt-casier-filters">' + filters.map(function (x) {
        return '<button type="button" class="mdt-casier-filter' + (state.depositionFilter === x.id ? " on" : "") + '" data-deposition-filter="' + x.id + '">' +
          esc(x.label) + '<span>' + x.n + "</span></button>";
      }).join("") + "</div></div>";
  }
  function depositionRecordRow(r) {
    var data = r.data || {};
    var st = depositionStatusOf(r);
    var on = String(state.depositionSelectedId) === String(r.id);
    return '<article class="mdt-casier-card deposition' + (st !== "open" ? " sealed" : "") + (on ? " on" : "") + '" data-deposition-open="' + esc(r.id) + '">' +
      '<div class="mdt-casier-card-top">' +
        '<span class="mdt-deposition-tag">Déposition</span>' +
        '<span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(depositionStatusLabel(st)) + "</span>" +
      "</div>" +
      '<div class="mdt-casier-card-title">' + esc(r.title || "Déposition") + "</div>" +
      '<div class="mdt-casier-card-meta">' +
        esc(r.date || r.created_at || "—") +
        (r.author_name ? " · " + esc(r.author_name) : "") +
      "</div>" +
      (data.location || r.location ? '<div class="mdt-casier-card-loc">' + esc(data.location || r.location) + "</div>" : "") +
      '<div class="mdt-casier-card-actions">' +
        '<button type="button" class="mdt-btn ghost sm" data-deposition-open="' + esc(r.id) + '">Détail</button>' +
        '<button type="button" class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
        (st === "open"
          ? '<button type="button" class="mdt-btn ghost sm" data-deposition-status="' + esc(r.id) + '" data-status="closed">Clôturer</button>'
          : '<button type="button" class="mdt-btn ghost sm" data-deposition-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
        '<button type="button" class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Suppr.</button>' +
      "</div></article>";
  }
  function depositionDetailPanel(r) {
    if (!r) return '<div class="mdt-card mdt-casier-detail mdt-casier-detail-empty"><div class="mdt-empty">Sélectionne une déposition</div></div>';
    var data = r.data || {};
    var st = depositionStatusOf(r);
    var content = r.content || data.content || data.description || "";
    return '<div class="mdt-card mdt-casier-detail">' +
      '<div class="mdt-casier-detail-head">' +
        '<div><span class="mdt-deposition-tag">Déposition</span> <span class="mdt-casier-st st-' + (st === "open" ? "active" : st) + '">' + esc(depositionStatusLabel(st)) + "</span></div>" +
        '<div class="mdt-casier-detail-actions">' +
          '<button class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
          (st === "open"
            ? '<button class="mdt-btn ghost sm" data-deposition-status="' + esc(r.id) + '" data-status="closed">Clôturer</button>'
            : '<button class="mdt-btn ghost sm" data-deposition-status="' + esc(r.id) + '" data-status="open">Rouvrir</button>') +
          (st !== "archived" ? '<button class="mdt-btn ghost sm" data-deposition-status="' + esc(r.id) + '" data-status="archived">Archiver</button>' : "") +
          '<button class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Supprimer</button>' +
        "</div></div>" +
      '<h2 class="mdt-casier-detail-title">' + esc(r.title || "Déposition") + "</h2>" +
      '<div class="mdt-kv mdt-casier-kv">' +
        kv("Date", r.date || r.created_at || "—") +
        kv("Lieu", data.location || r.location || "—") +
        kv("Officier", r.author_name || data.officers || "—") +
        kv("Réf.", "DP-" + (r.id || "—")) +
      "</div>" +
      '<div class="mdt-casier-detail-body"><h4>Contenu</h4><p>' + esc(content || "Aucun détail rédigé.") + "</p></div>" +
    "</div>";
  }
  function pageDepositions() {
    if (!state.selected) {
      return dossierCitizenPick("Dépositions", "Recherche un citoyen pour consulter ou rédiger une déposition.");
    }
    var list = filteredDepositionRecords(state.records || []);
    var selectedRec = (state.records || []).find(function (r) { return String(r.id) === String(state.depositionSelectedId); }) || null;
    if (!selectedRec && list.length) { selectedRec = list[0]; state.depositionSelectedId = selectedRec.id; }
    return '<div class="mdt-casier-page">' +
      dossierHero(state.selected, "deposition", "+ Déposition", depositionSummaryStrip(state.depositionSummary || {})) +
      '<div class="mdt-casier-grid">' +
        '<div class="mdt-card mdt-casier-list">' +
          '<div class="mdt-casier-list-head"><h3>Dépositions</h3><span class="c">' + list.length + "</span></div>" +
          '<div class="mdt-dossier-search"><input class="mdt-search" id="q-deposition" placeholder="Rechercher dans les dépositions…" value="' + esc(state.depositionQuery || "") + '"/></div>' +
          '<div class="mdt-casier-list-scroll">' +
            (list.length ? list.map(depositionRecordRow).join("") : '<div class="mdt-empty">Aucune déposition pour ce filtre</div>') +
          "</div></div>" +
        depositionDetailPanel(selectedRec) +
      "</div></div>";
  }

  function pageRecords() {
    var conf = RECORD_MAP[state.page];
    if (!state.selected) {
      var sorted = sortAlpha(state.citizens || [], function (c) { return nameOf(c); });
      return '<div class="mdt-card" style="margin-bottom:10px"><input class="mdt-search" id="q-cit" placeholder="Chercher un citoyen…" value="' + esc(state.citizenQuery) + '"/></div>' +
        '<div class="mdt-card">' + rows(sorted, function (c) {
          return '<div class="mdt-row" data-pick="' + esc(c.identifier || "") + '"><div class="grow"><div class="t">' + esc(nameOf(c)) + '</div><div class="s">' + esc(c.dateofbirth || "") + "</div></div></div>";
        }) + "</div>";
    }
    var recs = sortAlpha(state.records || [], function (r) { return r.title || ""; });
    return '<div class="mdt-card" style="margin-bottom:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
      '<div class="grow"><strong>' + esc(nameOf(state.selected)) + '</strong> · ' + esc(conf.title) + "</div>" +
      '<button class="mdt-btn ghost sm" data-clear-sel>Changer</button>' +
      '<button class="mdt-btn sm" data-open-form="' + conf.form + '">+ Nouveau</button></div>' +
      '<div class="mdt-card">' + rows(recs, function (r) {
        var data = r.data || {};
        return '<div class="mdt-row"><div class="grow"><div class="t">' + esc(r.title || r.offense || "Document") + '</div><div class="s">' + esc(r.created_at || "") + " · " + esc(r.author_name || "") + " · " + esc(r.content || data.description || "").slice(0, 80) + "</div></div>" +
          '<button class="mdt-btn ghost sm" data-edit-record="' + esc(r.id) + '">Modifier</button>' +
          '<button class="mdt-btn danger sm" data-del-record="' + esc(r.id) + '">Suppr.</button></div>';
      }) + "</div>";
  }

  /* ========== FULL FORMS ========== */
  function openForm(type, citizenId) {
    var id = citizenId || (state.selected && state.selected.identifier) || "";
    var citizen = state.selected && state.selected.identifier === id ? state.selected : (state.citizens.find(function (c) { return c.identifier === id; }) || null);
    state.form = {
      type: type,
      identifier: id,
      citizen: citizen,
      values: {
        title: "",
        description: "",
        content: "",
        location: "",
        date: nowStamp(),
        severity: "minor",
        charges: "",
        jail_time: "",
        amount: "",
        fineId: "",
        reason: "",
        plaintiffs: "",
        witnesses: "",
        officers: (state.data && state.data.playerName) || "",
        status: "open",
        priority: "normal",
        category: "call",
        units: "",
        persons: "",
        outcome: "",
        warrant_type: "search",
      },
      pickQuery: "",
      pickList: state.citizens.slice(0, 50),
    };
    state.mode = "form";
    var needFines = type === "fine" || type === "arrest_report" || type === "criminal_record";
    var p = needFines && !state.fineTypes.length ? nui("police:getFineTypes").then(function (d) {
      state.fineTypes = Array.isArray(d) ? d : [];
    }) : Promise.resolve();
    if (!state.citizens.length) {
      p = p.then(loadAllCitizens).then(function () {
        if (state.form) state.form.pickList = state.citizens.slice(0, 50);
      });
    }
    p.then(render);
  }

  function formMeta(type) {
    return ({
      criminal_record: { title: "Casier judiciaire", prefix: "CJ", color: "#8b5cf6", create: "police:createCriminalRecord" },
      intervention_report: { title: "Rapport d'intervention", prefix: "RI", color: "#0a84ff", create: "police:createInterventionReport" },
      arrest_report: { title: "Rapport d'arrestation", prefix: "RA", color: "#ef4444", create: "police:createArrestReport" },
      complaint: { title: "Registre de plainte", prefix: "PL", color: "#f59e0b", create: "police:createComplaint" },
      deposition: { title: "Déposition", prefix: "DP", color: "#06b6d4", create: "police:createDeposition" },
      fine: { title: "Amende / Contravention", prefix: "AM", color: "#22c55e", create: "police:createFine" },
      warrant: { title: "Mandat de recherche", prefix: "MD", color: "#f97316", create: "police:createWarrant" },
    })[type] || { title: "Document", prefix: "DOC", color: "#0a84ff", create: null };
  }

  function renderForm() {
    var f = state.form;
    if (!f) { state.mode = "mdt"; renderMdt(); return; }
    var meta = formMeta(f.type);
    var v = f.values;
    var citName = f.citizen ? nameOf(f.citizen) : (f.identifier ? f.identifier : "Non sélectionné");

    body.innerHTML =
      '<div class="mdt-form-view">' +
        '<div class="mdt-form-top">' +
          '<button class="mdt-btn ghost sm" id="btn-form-back">‹ Retour</button>' +
          '<h1>' + esc(meta.title) + "</h1>" +
          '<button class="mdt-btn" id="btn-form-save">Enregistrer le document</button>' +
        "</div>" +
        '<div class="mdt-form-body"><div class="mdt-doc">' +
          '<div class="mdt-doc-head"><div class="stamp" style="background:' + meta.color + '33;color:#fff">' + esc(meta.prefix) + "</div>" +
            "<div><h2>" + esc(meta.title) + '</h2><p>Document officiel · ' + esc(nowStamp()) + " · Agent : " + esc((state.data && state.data.playerName) || "—") + "</p></div></div>" +

          '<div class="mdt-doc-section"><h3>1. Citoyen concerné</h3>' +
            (f.identifier
              ? '<div class="mdt-row on"><div class="grow"><div class="t">' + esc(citName) + '</div><div class="s">' + esc(f.identifier) + "</div></div>" +
                '<button class="mdt-btn sm ghost" id="btn-form-change-cit">Changer</button></div>'
              : '<input class="mdt-search" id="f-cit-q" placeholder="Rechercher un personnage…"/><div class="mdt-citizen-box" id="f-cit-list">' +
                rows(f.pickList, function (c) {
                  return '<div class="mdt-row" data-form-pick="' + esc(c.identifier) + '"><div class="grow"><div class="t">' + esc(nameOf(c)) + '</div><div class="s">' + esc(c.dateofbirth || "") + "</div></div></div>";
                }) + "</div>") +
          "</div>" +

          formFieldsHtml(f.type, v, meta) +

          '<div class="mdt-form-foot">' +
            '<button class="mdt-btn ghost" id="btn-form-cancel">Annuler</button>' +
            '<button class="mdt-btn" id="btn-form-save-2">Valider et enregistrer</button>' +
          "</div>" +
        "</div></div></div>";

    bindFormEvents();
    enhanceSelects(host);
  }

  function formFieldsHtml(type, v, meta) {
    if (type === "criminal_record") {
      return '<div class="mdt-doc-section"><h3>2. Qualification</h3><div class="mdt-fields">' +
        '<div class="mdt-field full"><label>Gravité</label><div class="mdt-chips">' +
          chip("severity", "minor", "Délit mineur", v.severity) +
          chip("severity", "major", "Délit majeur", v.severity) +
          chip("severity", "crime", "Crime", v.severity) +
        "</div></div>" +
        field("title", "Infraction / titre", v.title, "Ex: Vol aggravé, coups et blessures…") +
        field("jail_time", "Peine (mois)", v.jail_time, "0", "number") +
        field("charges", "Articles / charges", v.charges, "Articles du code pénal…", "text", true) +
        "</div></div>" +
        '<div class="mdt-doc-section"><h3>3. Faits</h3><div class="mdt-fields">' +
        field("location", "Lieu des faits", v.location, "Rue, quartier…") +
        field("date", "Date / heure", v.date) +
        field("description", "Description complète des faits", v.description, "Rédigez le récit détaillé…", "textarea", true) +
        field("officers", "Officiers rédacteurs", v.officers) +
        "</div></div>" +
        finePickerHtml("Infraction catalogue (optionnel)", v);
    }
    if (type === "intervention_report") {
      return '<div class="mdt-doc-section"><h3>2. Qualification</h3><div class="mdt-fields">' +
        '<div class="mdt-field full"><label>Priorité</label><div class="mdt-chips">' +
          chip("priority", "low", "Basse", v.priority) +
          chip("priority", "normal", "Normale", v.priority) +
          chip("priority", "high", "Urgent", v.priority) +
        "</div></div>" +
        '<div class="mdt-field full"><label>Catégorie</label><div class="mdt-chips">' +
          chip("category", "call", "Appel", v.category) +
          chip("category", "backup", "Renfort", v.category) +
          chip("category", "traffic", "Circulation", v.category) +
          chip("category", "patrol", "Patrouille", v.category) +
          chip("category", "other", "Autre", v.category) +
        "</div></div>" +
        field("title", "Objet de l'intervention", v.title, "Ex: Trouble à l'ordre public — Vinewood") +
        field("location", "Lieu", v.location, "Adresse / zone") +
        field("date", "Date / heure", v.date) +
        "</div></div>" +
        '<div class="mdt-doc-section"><h3>3. Déroulement</h3><div class="mdt-fields">' +
        field("units", "Unités / patrouilles", v.units, "Alpha-1, Bravo-2…") +
        field("persons", "Personnes impliquées", v.persons, "Noms / descriptions", "text", true) +
        field("description", "Compte-rendu d'intervention", v.description, "Circonstances, actions, observations…", "textarea", true) +
        field("outcome", "Issue / suite donnée", v.outcome, "Arrestation, médiation, classement…", "textarea", true) +
        field("officers", "Agents intervenants", v.officers, "", "text", true) +
        "</div></div>";
    }
    if (type === "arrest_report") {
      return '<div class="mdt-doc-section"><h3>2. Arrestation</h3><div class="mdt-fields">' +
        field("title", "Motif d'arrestation", v.title, "Ex: Arrestation pour vol à main armée") +
        field("location", "Lieu d'interpellation", v.location, "Adresse précise") +
        field("date", "Date / heure", v.date) +
        field("jail_time", "Garde à vue / peine (mois)", v.jail_time, "0", "number") +
        field("charges", "Charges retenues", v.charges, "Liste des charges…", "text", true) +
        field("description", "Compte-rendu d'arrestation", v.description, "Circonstances, résistance, objets saisis…", "textarea", true) +
        field("witnesses", "Témoins", v.witnesses) +
        field("officers", "Agents intervenants", v.officers, "", "text", true) +
        "</div></div>" + finePickerHtml("Infractions liées", v);
    }
    if (type === "complaint") {
      return '<div class="mdt-doc-section"><h3>2. Plainte</h3><div class="mdt-fields">' +
        field("plaintiffs", "Plaignant(s)", v.plaintiffs, "Nom du plaignant (classement A→Z)") +
        field("title", "Objet de la plainte", v.title, "Ex: Plainte pour harcèlement") +
        field("location", "Lieu des faits", v.location) +
        field("date", "Date des faits", v.date) +
        field("description", "Déclaration / faits rapportés", v.description, "Déclaration complète du plaignant…", "textarea", true) +
        field("witnesses", "Témoins éventuels", v.witnesses) +
        field("officers", "Officier destinataire", v.officers) +
        "</div></div>";
    }
    if (type === "deposition") {
      return '<div class="mdt-doc-section"><h3>2. Déposition</h3><div class="mdt-fields">' +
        field("title", "Titre de la déposition", v.title, "Ex: Audition témoin — affaire X") +
        field("location", "Lieu de l'audition", v.location, "Commissariat / local") +
        field("date", "Date / heure", v.date) +
        field("content", "Contenu de la déposition", v.content, "Déclaration intégrale…", "textarea", true) +
        field("officers", "Officier d'audition", v.officers) +
        "</div></div>";
    }
    if (type === "fine") {
      return '<div class="mdt-doc-section"><h3>2. Amende</h3><div class="mdt-fields">' +
        field("title", "Libellé", v.title, "Ex: Excès de vitesse") +
        field("amount", "Montant ($)", v.amount, "500", "number") +
        field("location", "Lieu", v.location) +
        field("date", "Date", v.date) +
        field("description", "Observations", v.description, "", "textarea", true) +
        "</div></div>" + finePickerHtml("Choisir une amende du catalogue", v, true);
    }
    if (type === "warrant") {
      return '<div class="mdt-doc-section"><h3>2. Mandat</h3><div class="mdt-fields">' +
        '<div class="mdt-field full"><label>Type</label><div class="mdt-chips">' +
          chip("warrant_type", "search", "Recherche", v.warrant_type || "search") +
          chip("warrant_type", "arrest", "Arrestation", v.warrant_type || "search") +
          chip("warrant_type", "appearance", "Comparution", v.warrant_type || "search") +
        "</div></div>" +
        field("reason", "Motif du mandat", v.reason, "Ex: Comparution / recherche…", "text", true) +
        field("location", "Juridiction / zone", v.location) +
        field("date", "Date d'émission", v.date) +
        field("description", "Détails / instructions", v.description, "", "textarea", true) +
        field("officers", "Magistrat / Officier", v.officers) +
        "</div></div>";
    }
    return "";
  }

  function field(key, label, value, placeholder, type, full) {
    type = type || "text";
    var cls = "mdt-field" + (full ? " full" : "");
    if (type === "textarea") {
      return '<div class="' + cls + '"><label>' + esc(label) + '</label><textarea data-f="' + key + '" placeholder="' + esc(placeholder || "") + '">' + esc(value || "") + "</textarea></div>";
    }
    return '<div class="' + cls + '"><label>' + esc(label) + '</label><input data-f="' + key + '" type="' + type + '" value="' + esc(value || "") + '" placeholder="' + esc(placeholder || "") + '"/></div>';
  }
  function chip(group, value, label, current) {
    return '<button type="button" class="mdt-chip' + (current === value ? " on" : "") + '" data-chip-group="' + group + '" data-chip-value="' + value + '">' + esc(label) + "</button>";
  }
  function finePickerHtml(title, v, required) {
    if (!state.fineTypes.length) return "";
    return '<div class="mdt-doc-section"><h3>' + esc(title) + (required ? " *" : "") + '</h3><div class="mdt-fine-list">' +
      state.fineTypes.slice(0, 80).map(function (ft) {
        var id = String(ft.id || ft.fineId || "");
        var label = ft.label || ft.name || ft.offense || ("Amende #" + id);
        var amount = ft.amount != null ? ft.amount : "";
        return '<div class="mdt-row' + (String(v.fineId) === id ? " on" : "") + '" data-fine-id="' + esc(id) + '" data-fine-label="' + esc(label) + '" data-fine-amount="' + esc(amount) + '"><div class="grow"><div class="t">' + esc(label) + '</div><div class="s">' + esc(ft.category || "") + (amount !== "" ? " · " + amount + " $" : "") + "</div></div></div>";
      }).join("") + "</div></div>";
  }

  function bindFormEvents() {
    var f = state.form;
    if (!f) return;

    body.querySelectorAll("[data-f]").forEach(function (el) {
      el.addEventListener("input", function () { f.values[el.getAttribute("data-f")] = el.value; });
    });
    body.querySelectorAll("[data-chip-group]").forEach(function (el) {
      el.addEventListener("click", function () {
        f.values[el.getAttribute("data-chip-group")] = el.getAttribute("data-chip-value");
        renderForm();
      });
    });
    body.querySelectorAll("[data-fine-id]").forEach(function (el) {
      el.addEventListener("click", function () {
        f.values.fineId = el.getAttribute("data-fine-id");
        f.values.title = f.values.title || el.getAttribute("data-fine-label") || "";
        var amt = el.getAttribute("data-fine-amount");
        if (amt) f.values.amount = amt;
        if (!f.values.charges) f.values.charges = el.getAttribute("data-fine-label") || "";
        renderForm();
      });
    });

    var back = function () { state.form = null; state.mode = "mdt"; render(); };
    var b1 = document.getElementById("btn-form-back");
    var b2 = document.getElementById("btn-form-cancel");
    if (b1) b1.onclick = back;
    if (b2) b2.onclick = back;

    var change = document.getElementById("btn-form-change-cit");
    if (change) change.onclick = function () {
      f.identifier = ""; f.citizen = null; renderForm();
    };

    var q = document.getElementById("f-cit-q");
    if (q) {
      q.oninput = function () {
        f.pickQuery = q.value;
        var term = f.pickQuery.trim().toLowerCase();
        if (term.length >= 2) {
          searchCitizens(f.pickQuery).then(function () {
            f.pickList = state.citizens.slice(0, 50);
            var box = document.getElementById("f-cit-list");
            if (box) box.innerHTML = rows(f.pickList, function (c) {
              return '<div class="mdt-row" data-form-pick="' + esc(c.identifier) + '"><div class="grow"><div class="t">' + esc(nameOf(c)) + '</div></div></div>';
            });
            bindFormPick();
          });
        } else {
          f.pickList = state.citizens.slice(0, 50);
          var box = document.getElementById("f-cit-list");
          if (box) box.innerHTML = rows(f.pickList, function (c) {
            return '<div class="mdt-row" data-form-pick="' + esc(c.identifier) + '"><div class="grow"><div class="t">' + esc(nameOf(c)) + '</div></div></div>';
          });
          bindFormPick();
        }
      };
      bindFormPick();
    }

    function save() { submitForm(); }
    var s1 = document.getElementById("btn-form-save");
    var s2 = document.getElementById("btn-form-save-2");
    if (s1) s1.onclick = save;
    if (s2) s2.onclick = save;
  }

  function bindFormPick() {
    var box = document.getElementById("f-cit-list");
    if (!box || !state.form) return;
    box.onclick = function (e) {
      var row = e.target.closest("[data-form-pick]");
      if (!row) return;
      var id = row.getAttribute("data-form-pick");
      state.form.identifier = id;
      state.form.citizen = state.citizens.find(function (c) { return c.identifier === id; }) || { identifier: id };
      openCitizen(id).then(function () {
        if (state.form) state.form.citizen = state.selected;
        renderForm();
      });
    };
  }

  function submitForm() {
    var f = state.form;
    if (!f || !f.identifier) { alert("Sélectionnez un citoyen"); return; }
    var meta = formMeta(f.type);
    var v = f.values;
    if (f.type === "warrant") {
      nui("police:createWarrant", {
        identifier: f.identifier,
        reason: v.reason || v.title || v.description || "Mandat",
        location: v.location,
        description: v.description,
        officers: v.officers,
        date: v.date,
        warrant_type: v.warrant_type || "search",
      }).then(afterSave);
      return;
    }

    var title = v.title || meta.title;
    var content = v.description || v.content || "";
    if (f.type === "criminal_record" && v.charges) content = (v.charges + "\n\n" + content).trim();
    if (f.type === "arrest_report" && v.charges) content = (v.charges + "\n\n" + content).trim();

    var payload = {
      identifier: f.identifier,
      title: title,
      content: content,
      description: content,
      location: v.location,
      date: v.date,
      severity: v.severity || "minor",
      status: (f.type === "intervention_report" || f.type === "arrest_report" || f.type === "complaint") ? "open" : "active",
      priority: v.priority || "normal",
      category: v.category || "call",
      charges: v.charges,
      jail_time: v.jail_time ? Number(v.jail_time) : 0,
      plaintiffs: v.plaintiffs,
      witnesses: v.witnesses,
      officers: v.officers,
      units: v.units,
      persons: v.persons,
      outcome: v.outcome,
      fineId: v.fineId || undefined,
      amount: v.amount ? Number(v.amount) : undefined,
    };

    if (!meta.create) return;
    nui(meta.create, payload).then(afterSave);

    function afterSave(res) {
      if (res && res.success === false) {
        alert(res.message || "Échec de l'enregistrement");
        return;
      }
      var id = f.identifier;
      var type = f.type;
      state.form = null;
      state.mode = "mdt";
      if (type === "warrant") state.page = "warrants";
      else {
        var page = Object.keys(RECORD_MAP).find(function (k) { return RECORD_MAP[k].form === type; });
        if (page) { state.page = page; state.recordTab = page; }
      }
      var chain = type === "warrant"
        ? loadWarrantBoard()
        : openCitizen(id).then(loadCitizenRecords);
      chain.then(render);
    }
  }

  /* ========== MODALS ========== */
  function closeAllCselects(except) {
    host.querySelectorAll(".mdt-cselect.open").forEach(function (w) {
      if (except && w === except) return;
      w.classList.remove("open");
    });
  }

  function enhanceSelects(root) {
    root = root || host;
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("select").forEach(function (sel) {
      if (sel.classList.contains("mdt-cselect-native") && sel.closest(".mdt-cselect")) {
        var existing = sel.closest(".mdt-cselect");
        var btn0 = existing.querySelector(".mdt-cselect-btn .mdt-cselect-label");
        if (btn0) {
          var cur = sel.options[sel.selectedIndex];
          btn0.textContent = cur ? cur.text : "";
        }
        if (sel.disabled) existing.classList.add("is-disabled");
        else existing.classList.remove("is-disabled");
        return;
      }
      if (sel.closest(".mdt-cselect")) return;

      var wrap = document.createElement("div");
      wrap.className = "mdt-cselect" + (sel.disabled ? " is-disabled" : "");
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      sel.classList.add("mdt-cselect-native");
      sel.setAttribute("tabindex", "-1");
      sel.setAttribute("aria-hidden", "true");

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mdt-cselect-btn";
      btn.setAttribute("aria-haspopup", "listbox");
      var label = document.createElement("span");
      label.className = "mdt-cselect-label";
      var chev = document.createElement("span");
      chev.className = "mdt-cselect-chev";
      chev.setAttribute("aria-hidden", "true");
      btn.appendChild(label);
      btn.appendChild(chev);

      var menu = document.createElement("div");
      menu.className = "mdt-cselect-menu";
      menu.setAttribute("role", "listbox");

      function syncLabel() {
        var opt = sel.options[sel.selectedIndex];
        label.textContent = opt ? opt.text : "";
        menu.querySelectorAll(".mdt-cselect-opt").forEach(function (o) {
          o.classList.toggle("on", o.getAttribute("data-value") === sel.value);
        });
      }

      function rebuildOptions() {
        menu.innerHTML = "";
        Array.prototype.forEach.call(sel.options, function (opt) {
          if (opt.hidden) return;
          var o = document.createElement("button");
          o.type = "button";
          o.className = "mdt-cselect-opt" + (opt.selected ? " on" : "");
          o.setAttribute("data-value", opt.value);
          o.setAttribute("role", "option");
          o.textContent = opt.text;
          if (opt.disabled) o.disabled = true;
          o.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (opt.disabled) return;
            sel.value = opt.value;
            syncLabel();
            wrap.classList.remove("open");
            try {
              sel.dispatchEvent(new Event("change", { bubbles: true }));
            } catch (err) {
              var evt = document.createEvent("HTMLEvents");
              evt.initEvent("change", true, false);
              sel.dispatchEvent(evt);
            }
          });
          menu.appendChild(o);
        });
      }

      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (sel.disabled) return;
        var open = wrap.classList.contains("open");
        closeAllCselects();
        if (!open) {
          rebuildOptions();
          syncLabel();
          wrap.classList.add("open");
        }
      });

      wrap.appendChild(btn);
      wrap.appendChild(menu);
      syncLabel();
    });
  }

  host.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".mdt-cselect")) closeAllCselects();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.keyCode === 27) closeAllCselects();
  });

  function renderModal() {
    var slot = document.getElementById("mdt-modals");
    try {
    if (!slot) return;
    if (!state.modal) { slot.innerHTML = ""; return; }
    var m = state.modal;
    if (m.kind === "rename") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Nom de l\'iPad</h3><div class="mdt-form"><label>Nom<input id="m-title" value="' + esc(deviceName()) + '"/></label><div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">OK</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var n = slot.querySelector("#m-title").value.trim() || "iPad Police";
        saveDeviceName(n);
        var el = document.getElementById("mdt-devname"); if (el) el.textContent = n;
        state.modal = null; renderModal(); render();
      };
      return;
    }

    if (m.kind === "rebuildMats") {
      var gaps = state.matriculeGaps || [];
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Mettre à jour les matricules</h3>' +
        '<p class="lead" style="margin:0 0 12px">Renumérote tous les effectifs en 1, 2, 3… (par grade puis nom).' +
        (gaps.length ? "<br/>Trous détectés : <b>" + esc(gaps.join(", ")) + "</b>" : " Aucun trou actuellement.") +
        "</p>" +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Confirmer</button></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        state.modal = null; renderModal();
        nui("police:units:rebuildMatricules").then(function (res) {
          if (res && res.success === false) {
            state.modal = {
              kind: "info",
              title: "Matricules",
              message: res.message || "Échec de la mise à jour (haut grade requis).",
            };
            renderModal();
            return null;
          }
          return loadOfficers().then(render);
        });
      };
      return;
    }
    if (m.kind === "info") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>' + esc(m.title || "Info") + '</h3><p class="lead" style="margin:0 0 12px">' + esc(m.message || "") + '</p><div class="mdt-form-actions"><button class="mdt-btn" id="m-ok">OK</button></div></div></div>';
      slot.querySelector("#m-ok").onclick = function () { state.modal = null; renderModal(); };
      return;
    }
    if (m.kind === "confirmDelete") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Supprimer le document ?</h3><p class="lead" style="margin:0 0 12px">Cette action est définitive.</p><div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn danger" id="m-ok">Supprimer</button></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var rid = m.recordId;
        state.modal = null; renderModal();
        nui("police:deleteRecord", { id: Number(rid) }).then(function () { return loadCitizenRecords(); }).then(render);
      };
      return;
    }
    if (m.kind === "createPatrol") {
      var free = (state.officers || []).filter(function (o) { return o.online && o.serverId; });
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal" style="width:min(520px,94%)"><h3>Nouvelle patrouille</h3><div class="mdt-form">' +
        '<label>Nom<input id="m-title" type="text" placeholder="Alpha-1" autocomplete="off"/></label>' +
        '<div style="max-height:180px;overflow:auto;border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:6px">' +
        (free.length ? free.map(function (o) {
          return '<label style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="checkbox" class="m-mem" value="' + esc(o.serverId) + '"/> ' + esc(o.name || nameOf(o)) + " · " + esc(o.matricule || "—") + "</label>";
        }).join("") : '<p class="lead" style="margin:6px 0;opacity:.7">Aucun autre agent en ligne — tu seras seul dans la patrouille.</p>') +
        '</div><div class="mdt-form-actions"><button type="button" class="mdt-btn ghost" id="m-cancel">Annuler</button><button type="button" class="mdt-btn" id="m-ok">Créer</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        state.modal = null; renderModal();
      };
      slot.querySelector("#m-ok").onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        var name = (slot.querySelector("#m-title").value || "").trim();
        if (!name) {
          state.modal = { kind: "info", title: "Patrouille", message: "Donne un nom à la patrouille avant de créer." };
          renderModal();
          return;
        }
        var members = [];
        slot.querySelectorAll(".m-mem:checked").forEach(function (el) { members.push(Number(el.value)); });
        var btn = slot.querySelector("#m-ok");
        if (btn) { btn.disabled = true; btn.textContent = "Création…"; }
        nui("police:units:createUnit", { name: name, memberIds: members }).then(function (res) {
          if (!res || res.success === false) {
            state.modal = {
              kind: "info",
              title: "Patrouille",
              message: (res && res.message) || "Création impossible.",
            };
            renderModal();
            return null;
          }
          if (res.data) applyUnitsPayload(res.data);
          state.modal = null;
          renderModal();
          return loadPageData().then(render);
        });
      };
      return;
    }
    if (m.kind === "editMat") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Matricule — ' + esc(m.name || "") + '</h3><div class="mdt-form"><label>Matricule<input id="m-title" value="' + esc(m.current || "") + '"/></label><div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Enregistrer</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var mat = (slot.querySelector("#m-title").value || "").trim();
        state.modal = null; renderModal();
        if (!mat) return;
        nui("police:units:changeMatricule", { matricule: mat, targetIdentifier: m.identifier }).then(loadOfficers).then(render);
      };
      return;
    }
    if (m.kind === "editRecord") {
      var r = m.record || {};
      var rd = r.data || {};
      var isCasier = (r.record_type === "criminal_record") || state.page === "casier" || state.recordTab === "casier";
      var isInterv = (r.record_type === "intervention_report") || state.page === "intervention" || state.recordTab === "intervention";
      var isArrest = (r.record_type === "arrest_report") || state.page === "arrest" || state.recordTab === "arrest";
      var isComplaint = (r.record_type === "complaint") || state.page === "complaints" || state.recordTab === "complaints";
      var sev = casierSeverityOf(r);
      var st = casierStatusOf(r);
      var jail = Number(r.jail_time != null ? r.jail_time : rd.jail_time) || 0;
      var ipr = intervPriorityOf(r);
      var ist = intervStatusOf(r);
      var icat = intervCategoryOf(r);
      var ast = arrestStatusOf(r);
      var cst = complaintStatusOf(r);
      var editTitle = isCasier ? "Modifier l'inscription" : (isInterv || isArrest) ? "Modifier le rapport" : (isComplaint ? "Modifier la plainte" : "Modifier le document");
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal" style="width:min(560px,94%)"><h3>' + editTitle + '</h3><div class="mdt-form">' +
        (isComplaint ? '<label>Plaignant(s)<input id="m-plaintiffs" value="' + esc(rd.plaintiffs || r.plaintiffs || "") + '"/></label>' : "") +
        '<label>Titre<input id="m-title" value="' + esc(r.title || "") + '"/></label>' +
        (isCasier
          ? '<label>Gravité<select id="m-sev"><option value="minor"' + (sev === "minor" ? " selected" : "") + '>Délit mineur</option><option value="major"' + (sev === "major" ? " selected" : "") + '>Délit majeur</option><option value="crime"' + (sev === "crime" ? " selected" : "") + '>Crime</option></select></label>' +
            '<label>Peine (mois)<input id="m-jail" type="number" value="' + esc(String(jail)) + '"/></label>' +
            '<label>Statut<select id="m-status"><option value="active"' + (st === "active" ? " selected" : "") + '>Actif</option><option value="sealed"' + (st === "sealed" ? " selected" : "") + '>Scellé</option><option value="expunged"' + (st === "expunged" ? " selected" : "") + '>Effacé</option></select></label>' +
            '<label>Charges<input id="m-charges" value="' + esc(rd.charges || r.charges || "") + '"/></label>' +
            '<label>Lieu<input id="m-loc" value="' + esc(rd.location || r.location || "") + '"/></label>'
          : "") +
        (isInterv
          ? '<label>Priorité<select id="m-pri"><option value="low"' + (ipr === "low" ? " selected" : "") + '>Basse</option><option value="normal"' + (ipr === "normal" ? " selected" : "") + '>Normale</option><option value="high"' + (ipr === "high" ? " selected" : "") + '>Urgent</option></select></label>' +
            '<label>Catégorie<select id="m-cat"><option value="call"' + (icat === "call" ? " selected" : "") + '>Appel</option><option value="backup"' + (icat === "backup" ? " selected" : "") + '>Renfort</option><option value="traffic"' + (icat === "traffic" ? " selected" : "") + '>Circulation</option><option value="patrol"' + (icat === "patrol" ? " selected" : "") + '>Patrouille</option><option value="other"' + (icat === "other" ? " selected" : "") + '>Autre</option></select></label>' +
            '<label>Statut<select id="m-istatus"><option value="open"' + (ist === "open" ? " selected" : "") + '>Ouvert</option><option value="closed"' + (ist === "closed" ? " selected" : "") + '>Clôturé</option><option value="archived"' + (ist === "archived" ? " selected" : "") + '>Archivé</option></select></label>' +
            '<label>Lieu<input id="m-iloc" value="' + esc(rd.location || r.location || "") + '"/></label>' +
            '<label>Unités<input id="m-units" value="' + esc(rd.units || r.units || "") + '"/></label>' +
            '<label>Personnes<input id="m-persons" value="' + esc(rd.persons || r.persons || "") + '"/></label>' +
            '<label>Issue / suite<textarea id="m-outcome">' + esc(rd.outcome || r.outcome || "") + "</textarea></label>"
          : "") +
        (isArrest
          ? '<label>Statut<select id="m-astatus"><option value="open"' + (ast === "open" ? " selected" : "") + '>Ouvert</option><option value="closed"' + (ast === "closed" ? " selected" : "") + '>Clôturé</option><option value="archived"' + (ast === "archived" ? " selected" : "") + '>Archivé</option></select></label>' +
            '<label>Peine / GAV (mois)<input id="m-ajail" type="number" value="' + esc(String(jail)) + '"/></label>' +
            '<label>Charges<input id="m-acharges" value="' + esc(rd.charges || r.charges || "") + '"/></label>' +
            '<label>Lieu<input id="m-aloc" value="' + esc(rd.location || r.location || "") + '"/></label>' +
            '<label>Témoins<input id="m-awitness" value="' + esc(rd.witnesses || r.witnesses || "") + '"/></label>'
          : "") +
        (isComplaint
          ? '<label>Statut<select id="m-cstatus"><option value="open"' + (cst === "open" ? " selected" : "") + '>Ouverte</option><option value="closed"' + (cst === "closed" ? " selected" : "") + '>Classée</option><option value="rejected"' + (cst === "rejected" ? " selected" : "") + '>Rejetée</option><option value="archived"' + (cst === "archived" ? " selected" : "") + '>Archivée</option></select></label>' +
            '<label>Lieu<input id="m-cloc" value="' + esc(rd.location || r.location || "") + '"/></label>' +
            '<label>Témoins<input id="m-cwitness" value="' + esc(rd.witnesses || r.witnesses || "") + '"/></label>'
          : "") +
        '<label>Contenu / faits<textarea id="m-desc">' + esc(r.content || rd.description || "") + '</textarea></label>' +
        '<div class="s" style="color:var(--muted);font-size:12px">Modification · ' + esc(nowStamp()) + "</div>" +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Enregistrer</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var title = slot.querySelector("#m-title").value.trim();
        var content = slot.querySelector("#m-desc").value.trim();
        var payload = {
          id: r.id,
          title: title,
          content: content,
          description: content,
          edited_at: nowStamp(),
        };
        if (isCasier) {
          var sevEl = slot.querySelector("#m-sev");
          var jailEl = slot.querySelector("#m-jail");
          var stEl = slot.querySelector("#m-status");
          var chEl = slot.querySelector("#m-charges");
          var locEl = slot.querySelector("#m-loc");
          payload.severity = sevEl ? sevEl.value : sev;
          payload.jail_time = jailEl ? Number(jailEl.value) || 0 : jail;
          payload.status = stEl ? stEl.value : st;
          payload.charges = chEl ? chEl.value : (rd.charges || "");
          payload.location = locEl ? locEl.value : (rd.location || "");
        }
        if (isInterv) {
          var priEl = slot.querySelector("#m-pri");
          var catEl = slot.querySelector("#m-cat");
          var istEl = slot.querySelector("#m-istatus");
          var ilocEl = slot.querySelector("#m-iloc");
          var unitsEl = slot.querySelector("#m-units");
          var persEl = slot.querySelector("#m-persons");
          var outEl = slot.querySelector("#m-outcome");
          payload.priority = priEl ? priEl.value : ipr;
          payload.category = catEl ? catEl.value : icat;
          payload.status = istEl ? istEl.value : ist;
          payload.location = ilocEl ? ilocEl.value : (rd.location || "");
          payload.units = unitsEl ? unitsEl.value : (rd.units || "");
          payload.persons = persEl ? persEl.value : (rd.persons || "");
          payload.outcome = outEl ? outEl.value : (rd.outcome || "");
        }
        if (isArrest) {
          var astEl = slot.querySelector("#m-astatus");
          var ajEl = slot.querySelector("#m-ajail");
          var achEl = slot.querySelector("#m-acharges");
          var alocEl = slot.querySelector("#m-aloc");
          var awEl = slot.querySelector("#m-awitness");
          payload.status = astEl ? astEl.value : ast;
          payload.jail_time = ajEl ? Number(ajEl.value) || 0 : jail;
          payload.charges = achEl ? achEl.value : (rd.charges || "");
          payload.location = alocEl ? alocEl.value : (rd.location || "");
          payload.witnesses = awEl ? awEl.value : (rd.witnesses || "");
        }
        if (isComplaint) {
          var cstEl = slot.querySelector("#m-cstatus");
          var plEl = slot.querySelector("#m-plaintiffs");
          var clocEl = slot.querySelector("#m-cloc");
          var cwEl = slot.querySelector("#m-cwitness");
          payload.status = cstEl ? cstEl.value : cst;
          payload.plaintiffs = plEl ? plEl.value : (rd.plaintiffs || "");
          payload.location = clocEl ? clocEl.value : (rd.location || "");
          payload.witnesses = cwEl ? cwEl.value : (rd.witnesses || "");
        }
        state.modal = null; renderModal();
        nui("police:editRecord", payload).then(function () { return loadCitizenRecords(); }).then(render);
      };
      return;
    }

    if (m.kind === "codePenalEdit") {
      var item = m.item || {};
      var cats = (state.codePenal && state.codePenal.categories) || [
        { id: "contravention", label: "Contravention" },
        { id: "minor", label: "Délit mineur" },
        { id: "major", label: "Délit majeur" },
        { id: "crime", label: "Crime" },
      ];
      var curCat = item.category || "minor";
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>' + (item.id ? "Modifier l'infraction" : "Nouvelle infraction") + '</h3><div class="mdt-form">' +
        '<label>Nom / libellé<input id="m-title" value="' + esc(item.label || "") + '" placeholder="Ex: Excès de vitesse"/></label>' +
        '<label>Catégorie<select id="m-cat">' + cats.map(function (c) {
          return '<option value="' + esc(c.id) + '"' + (curCat === c.id ? " selected" : "") + ">" + esc(c.label) + "</option>";
        }).join("") + "</select></label>" +
        '<label>Montant ($)<input id="m-amount" type="number" value="' + esc(String(item.amount != null ? item.amount : "")) + '"/></label>' +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Enregistrer</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var payload = {
          id: item.id,
          label: (slot.querySelector("#m-title").value || "").trim(),
          category: slot.querySelector("#m-cat").value,
          amount: Number(slot.querySelector("#m-amount").value) || 0,
        };
        state.modal = null; renderModal();
        var api = item.id ? "police:updateCodePenal" : "police:addCodePenal";
        nui(api, payload).then(function (res) {
          if (!res || res.success === false) {
            state.modal = { kind: "info", title: "Code pénal", message: (res && res.message) || "Enregistrement impossible." };
            renderModal();
            return null;
          }
          return loadCodePenal().then(render);
        });
      };
      return;
    }
    if (m.kind === "confirmDeleteCodePenal") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Supprimer l\'infraction ?</h3><p class="lead" style="margin:0 0 12px">Cette action retire l\'entrée du code pénal.</p><div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn danger" id="m-ok">Supprimer</button></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var id = m.id;
        state.modal = null; renderModal();
        nui("police:deleteCodePenal", { id: Number(id) }).then(function (res) {
          if (!res || res.success === false) {
            state.modal = { kind: "info", title: "Code pénal", message: (res && res.message) || "Suppression impossible." };
            renderModal();
            return null;
          }
          return loadCodePenal().then(render);
        });
      };
      return;
    }
    if (m.kind === "depositionView") {
      var dv = m.record || {};
      var dvd = dv.data || {};
      var dvSt = depositionStatusOf(dv);
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal" style="width:min(620px,94%)">' +
        '<h3>Déposition DP-' + esc(String(dv.id || "")) + "</h3>" +
        '<div style="display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap">' +
          '<span class="mdt-deposition-tag">Déposition</span>' +
          '<span class="mdt-casier-st st-' + (dvSt === "open" ? "active" : dvSt) + '">' + esc(depositionStatusLabel(dvSt)) + "</span>" +
        "</div>" +
        '<div class="mdt-kv" style="margin-bottom:12px">' +
          kv("Titre", dv.title || "—") +
          kv("Date", dv.date || dv.created_at || "—") +
          kv("Lieu", dvd.location || dv.location || "—") +
          kv("Officier", dv.author_name || dvd.officers || "—") +
        "</div>" +
        '<p class="lead" style="white-space:pre-wrap;margin:0 0 14px">' + esc(dv.content || dvd.content || dvd.description || "Aucun détail.") + "</p>" +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Fermer</button><button class="mdt-btn" id="m-edit">Modifier</button></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-edit").onclick = function () { state.modal = { kind: "editRecord", record: dv }; renderModal(); };
      return;
    }
    if (m.kind === "arrestView") {
      var av = m.record || {};
      var avd = av.data || {};
      var avSt = arrestStatusOf(av);
      var avJail = Number(av.jail_time != null ? av.jail_time : avd.jail_time) || 0;
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal" style="width:min(620px,94%)">' +
        '<h3>Rapport RA-' + esc(String(av.id || "")) + "</h3>" +
        '<div style="display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap">' +
          '<span class="mdt-arrest-tag">Arrestation</span>' +
          '<span class="mdt-casier-st st-' + (avSt === "open" ? "active" : avSt) + '">' + esc(arrestStatusLabel(avSt)) + "</span>" +
        "</div>" +
        '<div class="mdt-kv" style="margin-bottom:12px">' +
          kv("Titre", av.title || "—") +
          kv("Date", av.date || av.created_at || "—") +
          kv("Lieu", avd.location || av.location || "—") +
          kv("Peine", avJail > 0 ? avJail + " mois" : "—") +
          kv("Charges", avd.charges || av.charges || "—") +
          kv("Agents", av.author_name || avd.officers || "—") +
        "</div>" +
        '<p class="lead" style="white-space:pre-wrap;margin:0 0 14px">' + esc(av.content || avd.description || "Aucun détail.") + "</p>" +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Fermer</button><button class="mdt-btn" id="m-edit">Modifier</button></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-edit").onclick = function () { state.modal = { kind: "editRecord", record: av }; renderModal(); };
      return;
    }
    if (m.kind === "complaintView") {
      var pv = m.record || {};
      var pvd = pv.data || {};
      var pvSt = complaintStatusOf(pv);
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal" style="width:min(620px,94%)">' +
        '<h3>Plainte PL-' + esc(String(pv.id || "")) + "</h3>" +
        '<div style="display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap">' +
          '<span class="mdt-complaint-tag">Plainte</span>' +
          '<span class="mdt-casier-st st-' + (pvSt === "open" ? "active" : pvSt) + '">' + esc(complaintStatusLabel(pvSt)) + "</span>" +
        "</div>" +
        '<div class="mdt-kv" style="margin-bottom:12px">' +
          kv("Plaignant(s)", complaintPlaintiff(pv) || "—") +
          kv("Objet", pv.title || "—") +
          kv("Date", pv.date || pv.created_at || "—") +
          kv("Lieu", pvd.location || pv.location || "—") +
          kv("Témoins", pvd.witnesses || pv.witnesses || "—") +
          kv("Officier", pv.author_name || pvd.officers || "—") +
        "</div>" +
        '<p class="lead" style="white-space:pre-wrap;margin:0 0 14px">' + esc(pv.content || pvd.description || "Aucun détail.") + "</p>" +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Fermer</button><button class="mdt-btn" id="m-edit">Modifier</button></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-edit").onclick = function () { state.modal = { kind: "editRecord", record: pv }; renderModal(); };
      return;
    }
    if (m.kind === "intervView") {
      var iv = m.record || {};
      var ivd = iv.data || {};
      var ivPr = intervPriorityOf(iv);
      var ivSt = intervStatusOf(iv);
      var ivCat = intervCategoryOf(iv);
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal" style="width:min(620px,94%)">' +
        '<h3>Rapport RI-' + esc(String(iv.id || "")) + "</h3>" +
        '<div style="display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap">' +
          '<span class="mdt-interv-pri pri-' + ivPr + '">' + esc(intervPriorityLabel(ivPr)) + "</span>" +
          '<span class="mdt-interv-cat">' + esc(intervCategoryLabel(ivCat)) + "</span>" +
          '<span class="mdt-casier-st st-' + (ivSt === "open" ? "active" : ivSt) + '">' + esc(intervStatusLabel(ivSt)) + "</span>" +
        "</div>" +
        '<div class="mdt-kv" style="margin-bottom:12px">' +
          kv("Titre", iv.title || "—") +
          kv("Date", iv.date || iv.created_at || "—") +
          kv("Lieu", ivd.location || iv.location || "—") +
          kv("Unités", ivd.units || iv.units || "—") +
          kv("Personnes", ivd.persons || iv.persons || "—") +
          kv("Agents", iv.author_name || ivd.officers || "—") +
        "</div>" +
        '<p class="lead" style="white-space:pre-wrap;margin:0 0 10px">' + esc(iv.content || ivd.description || "Aucun détail.") + "</p>" +
        (ivd.outcome || iv.outcome ? '<p class="lead" style="white-space:pre-wrap;margin:0 0 14px"><b>Issue :</b> ' + esc(ivd.outcome || iv.outcome) + "</p>" : "") +
        '<div class="mdt-form-actions">' +
          '<button class="mdt-btn ghost" id="m-cancel">Fermer</button>' +
          '<button class="mdt-btn" id="m-edit">Modifier</button>' +
        "</div></div></div>";
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-edit").onclick = function () {
        state.modal = { kind: "editRecord", record: iv };
        renderModal();
      };
      return;
    }
    if (m.kind === "casierView") {
      var cv = m.record || {};
      var cvd = cv.data || {};
      var cvSev = casierSeverityOf(cv);
      var cvSt = casierStatusOf(cv);
      var cvJail = Number(cv.jail_time != null ? cv.jail_time : cvd.jail_time) || 0;
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal" style="width:min(620px,94%)">' +
        '<h3>Inscription CJ-' + esc(String(cv.id || "")) + "</h3>" +
        '<div style="display:flex;gap:8px;margin:0 0 12px;flex-wrap:wrap">' +
          '<span class="mdt-casier-sev sev-' + cvSev + '">' + esc(casierSeverityLabel(cvSev)) + "</span>" +
          '<span class="mdt-casier-st st-' + cvSt + '">' + esc(casierStatusLabel(cvSt)) + "</span>" +
        "</div>" +
        '<div class="mdt-kv" style="margin-bottom:12px">' +
          kv("Titre", cv.title || "—") +
          kv("Date", cv.date || cv.created_at || "—") +
          kv("Lieu", cvd.location || cv.location || "—") +
          kv("Peine", cvJail > 0 ? cvJail + " mois" : "—") +
          kv("Charges", cvd.charges || cv.charges || "—") +
          kv("Rédacteur", cv.author_name || cvd.officers || "—") +
        "</div>" +
        '<p class="lead" style="white-space:pre-wrap;margin:0 0 14px">' + esc(cv.content || cvd.description || "Aucun détail.") + "</p>" +
        '<div class="mdt-form-actions">' +
          '<button class="mdt-btn ghost" id="m-cancel">Fermer</button>' +
          '<button class="mdt-btn" id="m-edit">Modifier</button>' +
        "</div></div></div>";
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-edit").onclick = function () {
        state.modal = { kind: "editRecord", record: cv };
        renderModal();
      };
      return;
    }
    if (m.kind === "wantedVeh") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Véhicule recherché</h3><div class="mdt-form"><label>Plaque<input id="m-plate"/></label><label>Motif<textarea id="m-desc"></textarea></label><div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Ajouter</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var plate = slot.querySelector("#m-plate").value.trim();
        var desc = slot.querySelector("#m-desc").value.trim();
        state.modal = null; renderModal();
        if (!plate) return;
        nui("police:addWantedVehicle", { plate: plate, reason: desc }).then(loadDashboard).then(render);
      };
      return;
    }
    if (m.kind === "wantedCit") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Avis de recherche</h3><div class="mdt-form"><label>Motif<input id="m-title"/></label><label>Détails<textarea id="m-desc"></textarea></label><div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Émettre</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var title = slot.querySelector("#m-title").value.trim();
        var desc = slot.querySelector("#m-desc").value.trim();
        var id = m.identifier;
        state.modal = null; renderModal();
        nui("police:addWantedNotice", { identifier: id, reason: title || desc, description: desc }).then(loadDashboard).then(render);
      };
      return;
    }
    if (m.kind === "calEvent") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Nouvel événement</h3><div class="mdt-form">' +
        '<label>Titre<input id="m-title" placeholder="Briefing, contrôle…"/></label>' +
        '<label>Heure<input id="m-time" type="time" value="09:00"/></label>' +
        '<label>Lieu<input id="m-place" placeholder="Commissariat…"/></label>' +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Ajouter</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var title = (slot.querySelector("#m-title").value || "").trim() || "Événement";
        var time = slot.querySelector("#m-time").value || "09:00";
        var place = (slot.querySelector("#m-place").value || "").trim();
        var key = m.date || state.calSelected;
        var map = loadCalEvents();
        if (!map[key]) map[key] = [];
        map[key].push({ id: "e_" + Date.now().toString(36), title: title, time: time, place: place });
        map[key].sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); });
        saveCalEvents(map);
        state.modal = null; renderModal(); renderApp();
      };
      return;
    }
    if (m.kind === "alarmEdit") {
      slot.innerHTML = '<div class="mdt-modal-bg"><div class="mdt-modal"><h3>Nouvelle alarme</h3><div class="mdt-form">' +
        '<label>Heure<input id="m-time" type="time" value="07:00"/></label>' +
        '<label>Libellé<input id="m-title" placeholder="Réveil service"/></label>' +
        '<div class="mdt-form-actions"><button class="mdt-btn ghost" id="m-cancel">Annuler</button><button class="mdt-btn" id="m-ok">Créer</button></div></div></div></div>';
      slot.querySelector("#m-cancel").onclick = function () { state.modal = null; renderModal(); };
      slot.querySelector("#m-ok").onclick = function () {
        var time = slot.querySelector("#m-time").value || "07:00";
        var label = (slot.querySelector("#m-title").value || "").trim() || "Alarme";
        var list = loadAlarms();
        list.push({ id: "a_" + Date.now().toString(36), time: time, label: label, on: true });
        list.sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); });
        saveAlarms(list);
        state.modal = null; renderModal();
        state.clockTab = "alarm";
        renderApp();
      };
      return;
    }
    } finally {
      enhanceSelects(host);
    }
  }

  function render() {
    if (!state.open) return;
    applyWallpaper();
    var needAlertMap = state.mode === "mdt" && state.page === "alerts";
    var needBraceletMap = state.mode === "mdt" && state.page === "bracelets";
    var needPlansMap = state.mode === "app" && state.app === "maps";
    var needClock = state.mode === "app" && state.app === "clock";
    host.classList.toggle("mdt-plans-open", needPlansMap);
    if (!needClock) stopClockTicks();
    if (!needAlertMap && !needPlansMap && !needBraceletMap) destroyAlertMap();
    if (state.mode === "launcher") renderLauncher();
    else if (state.mode === "settings") renderSettings();
    else if (state.mode === "app") renderApp();
    else if (state.mode === "form") renderForm();
    else renderMdt();
    renderModal();
    enhanceSelects(host);
    if (needAlertMap) setTimeout(mountAlertMap, 40);
    else if (needBraceletMap) setTimeout(mountBraceletMap, 40);
    else if (needPlansMap) setTimeout(mountPlansMap, 40);
    else destroyAlertMap();
  }

  /* ========== DATA ========== */
  function loadDashboard() {
    return nui("police:getDashboard").then(function (d) {
      state.dashboard = d || {};
      if (d && d.officers) state.officers = asArray(d.officers);
    });
  }
  function loadOfficers() {
    return Promise.all([
      nui("police:getOfficers").then(function (d) {
        state.officers = asArray(d);
      }),
      nui("police:units:matriculeGaps").then(function (d) {
        state.matriculeGaps = (d && d.gaps) || [];
      }).catch(function () { state.matriculeGaps = []; }),
      nui("police:units:getData").then(function (d) {
        applyUnitsPayload(d || {});
      }).catch(function () {}),
    ]);
  }
  function loadAllCitizens() {
    return nui("police:getAllCitizens", { limit: 400 }).then(function (d) {
      state.citizens = Array.isArray(d) ? d : [];
    });
  }
  function searchCitizens(q) {
    state.citizenQuery = q || "";
    if (!state.citizenQuery.trim()) return loadAllCitizens();
    return nui("police:searchCitizens", { query: state.citizenQuery, search: state.citizenQuery }).then(function (d) {
      state.citizens = Array.isArray(d) ? d : [];
    });
  }
  function openCitizen(id) {
    if (!id) return Promise.resolve();
    return nui("police:getCitizenProfile", { identifier: id }).then(function (d) {
      state.selected = d && d.identifier ? d : { identifier: id };
      return loadCitizenRecords();
    });
  }
  function loadCitizenRecords() {
    if (!state.selected || !state.selected.identifier) {
      state.records = [];
      state.casierSummary = { total: 0, active: 0, sealed: 0, minor: 0, major: 0, crime: 0, jailMonths: 0 };
      state.intervSummary = { total: 0, open: 0, closed: 0, archived: 0, high: 0, normal: 0, low: 0 };
      state.arrestSummary = { total: 0, open: 0, closed: 0, archived: 0, jailMonths: 0 };
      state.complaintSummary = { total: 0, open: 0, closed: 0, archived: 0, rejected: 0 };
      state.depositionSummary = { total: 0, open: 0, closed: 0, archived: 0 };
      return Promise.resolve();
    }
    var tab = RECORD_MAP[state.page] ? state.page : state.recordTab;
    var conf = RECORD_MAP[tab] || RECORD_MAP.casier;
    return nui(conf.get, { identifier: state.selected.identifier }).then(function (d) {
      if (conf.casier) {
        state.records = (d && Array.isArray(d.records)) ? d.records : (Array.isArray(d) ? d : []);
        state.casierSummary = (d && d.summary) || { total: state.records.length, active: 0, sealed: 0, minor: 0, major: 0, crime: 0, jailMonths: 0 };
        if (!state.casierSelectedId && state.records[0]) state.casierSelectedId = state.records[0].id;
        if (state.casierSelectedId && !state.records.some(function (r) { return String(r.id) === String(state.casierSelectedId); })) {
          state.casierSelectedId = state.records[0] ? state.records[0].id : null;
        }
      } else if (conf.intervention) {
        state.records = (d && Array.isArray(d.records)) ? d.records : (Array.isArray(d) ? d : []);
        state.intervSummary = (d && d.summary) || { total: state.records.length, open: 0, closed: 0, archived: 0, high: 0, normal: 0, low: 0 };
        if (!state.intervSelectedId && state.records[0]) state.intervSelectedId = state.records[0].id;
        if (state.intervSelectedId && !state.records.some(function (r) { return String(r.id) === String(state.intervSelectedId); })) {
          state.intervSelectedId = state.records[0] ? state.records[0].id : null;
        }
      } else if (conf.arrest) {
        state.records = (d && Array.isArray(d.records)) ? d.records : (Array.isArray(d) ? d : []);
        state.arrestSummary = (d && d.summary) || { total: state.records.length, open: 0, closed: 0, archived: 0, jailMonths: 0 };
        if (!state.arrestSelectedId && state.records[0]) state.arrestSelectedId = state.records[0].id;
        if (state.arrestSelectedId && !state.records.some(function (r) { return String(r.id) === String(state.arrestSelectedId); })) {
          state.arrestSelectedId = state.records[0] ? state.records[0].id : null;
        }
      } else if (conf.complaint) {
        state.records = (d && Array.isArray(d.records)) ? d.records : (Array.isArray(d) ? d : []);
        state.complaintSummary = (d && d.summary) || { total: state.records.length, open: 0, closed: 0, archived: 0, rejected: 0 };
        if (!state.complaintSelectedId && state.records[0]) state.complaintSelectedId = state.records[0].id;
        if (state.complaintSelectedId && !state.records.some(function (r) { return String(r.id) === String(state.complaintSelectedId); })) {
          state.complaintSelectedId = state.records[0] ? state.records[0].id : null;
        }
      } else if (conf.deposition) {
        state.records = (d && Array.isArray(d.records)) ? d.records : (Array.isArray(d) ? d : []);
        state.depositionSummary = (d && d.summary) || { total: state.records.length, open: 0, closed: 0, archived: 0 };
        if (!state.depositionSelectedId && state.records[0]) state.depositionSelectedId = state.records[0].id;
        if (state.depositionSelectedId && !state.records.some(function (r) { return String(r.id) === String(state.depositionSelectedId); })) {
          state.depositionSelectedId = state.records[0] ? state.records[0].id : null;
        }
      } else {
        state.records = Array.isArray(d) ? d : [];
      }
    });
  }
  function loadWarrantBoard() {
    return nui("police:getWarrantBoard", {}).then(function (d) {
      state.warrants = (d && Array.isArray(d.warrants)) ? d.warrants : (Array.isArray(d) ? d : []);
      state.warrantSummary = (d && d.summary) || { total: state.warrants.length, open: 0, closed: 0, executed: 0, cancelled: 0 };
      if (state.warrantSelectedId && !state.warrants.some(function (w) { return String(w.id) === String(state.warrantSelectedId); })) {
        state.warrantSelectedId = state.warrants[0] ? state.warrants[0].id : null;
      }
    });
  }
  function loadCodePenal() {
    return nui("police:getCodePenal", {}).then(function (d) {
      state.codePenal = {
        items: (d && Array.isArray(d.items)) ? d.items : [],
        categories: (d && Array.isArray(d.categories)) ? d.categories : [],
        canEdit: !!(d && d.canEdit),
      };
      state.fineTypes = state.codePenal.items;
    });
  }
  function searchVehicles(q) {
    state.vehicleQuery = q || "";
    return nui("police:searchVehicles", { query: state.vehicleQuery, plate: state.vehicleQuery }).then(function (d) {
      state.vehicles = Array.isArray(d) ? d : [];
      if (state.vehicles.length) {
        var keep = state.vehicleSelected && state.vehicles.find(function (x) {
          return String(x.plate) === String(state.vehicleSelected.plate);
        });
        state.vehicleSelected = keep || state.vehicles[0];
      } else {
        state.vehicleSelected = null;
      }
    });
  }
  function loadPageData() {
    if (state.page === "citizens") return searchCitizens(state.citizenQuery);
    if (state.page === "officers") return loadOfficers();
    if (state.page === "wanted") return loadDashboard();
    if (state.page === "warrants") return loadWarrantBoard();
    if (state.page === "codepenal") return loadCodePenal();
    if (state.page === "bracelets") return nui("police:getBraceletPlayers", {}).then(function (d) { state.bracelets = d || []; });
    if (state.page === "dispatch") {
      return Promise.all([
        loadOfficers(),
        nui("police:units:getData").then(function (d) { applyUnitsPayload(d || {}); }),
      ]);
    }
    if (state.page === "permissions") {
      return nui("police:getGradesPermissions").then(function (d) {
        state.gradePermCards = Array.isArray(d) ? d : [];
        if (state.selectedPermGrade == null && state.gradePermCards[0]) {
          state.selectedPermGrade = state.gradePermCards[0].grade;
        }
      });
    }
    if (state.page === "alerts") {
      return Promise.all([
        nui("police:mdt:getAlerts").then(function (d) { state.alerts = Array.isArray(d) ? d : []; }),
        nui("police:units:getData").then(function (d) { applyUnitsPayload(d || {}); }),
      ]);
    }
    if (state.page === "bracelets") {
      return nui("police:getBraceletPlayers").then(function (d) { state.bracelets = Array.isArray(d) ? d : []; });
    }
    if (RECORD_MAP[state.page]) {
      if (state.selected) return loadCitizenRecords();
      return searchCitizens(state.citizenQuery);
    }
    return Promise.resolve();
  }
  function openMdt(page) {
    state.mode = "mdt";
    state.page = page || "citizens";
    state.form = null;
    loadPageData().then(render);
  }

  /* ========== EVENTS ========== */
  function bindChrome() {
    var pwr = document.getElementById("mdt-pwr");
    var min = document.getElementById("mdt-min");
    var pill = document.getElementById("mdt-pill");
    var frameBtn = document.getElementById("mdt-frame-toggle");
    if (pwr) pwr.onclick = function () { nui("mdtApple:close"); };
    if (min) min.onclick = function () {
      nui("mdtApple:minimize");
      stopLiveUpdates();
      setOpen(false);
    };
    if (pill) pill.onclick = function () { state.mode = "launcher"; state.form = null; state.app = null; state.modal = null; render(); };
    if (frameBtn) frameBtn.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      applyFrameVariant(frameVariant() === "getac" ? "apple" : "getac");
    };
  }
  bindChrome();

  host.addEventListener("change", function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    if (el.hasAttribute("data-autosave-status")) {
      var uid = el.getAttribute("data-autosave-status");
      var status = el.value;
      nui("police:units:updateMeta", { unitId: Number(uid), status: status }).then(function () {
        return nui("police:units:getData");
      }).then(function (d) {
        state.units = (d && d.units) || state.units;
        state.myUnitId = d && d.myUnitId;
        render();
      });
    }
  });

  host.addEventListener("click", function (e) {
    var t = e.target.closest(
      "[data-open-mdt],[data-open-mdt-page],[data-open-settings],[data-open-app],[data-set-tab],[data-wall],[data-page],[data-to-launcher],[data-pick],[data-rec-tab],[data-open-form],[data-toggle-ppa],[data-add-wanted],[data-clear-sel],[data-form],[data-toggle-pref],[data-toggle-grade-perm],[data-perm-grade],[data-del-note],[data-note-open],[data-note-new],[data-note-del],[data-note-pin],[data-note-color],[data-safari-go],[data-cal-nav],[data-cal-today],[data-cal-day],[data-cal-add],[data-cal-del],[data-clock-tab],[data-sw],[data-timer],[data-timer-set],[data-alarm-toggle],[data-alarm-add],[data-edit-mat],[data-sel-unit],[data-close-unit],[data-assign-unit],[data-remove-member],[data-save-unit],[data-del-record],[data-edit-record],[data-sel-veh],[data-rm-wanted],[data-rm-wanted-veh],[data-warrant-close],[data-alert-wp],[data-alert-take],[data-alert-finish],[data-alert-need-patrol],[data-alert-clear],[data-alert-tab],[data-alert-focus],[data-company-focus],[data-map-zoom],[data-map-recenter],[data-map-layers],[data-bracelet-wp],[data-bracelet-focus],[data-bracelet-follow],[data-bracelet-remove],[data-casier-filter],[data-casier-open],[data-casier-status],[data-interv-filter],[data-interv-open],[data-interv-status],[data-arrest-filter],[data-arrest-open],[data-arrest-status],[data-complaint-filter],[data-complaint-open],[data-complaint-status],[data-deposition-filter],[data-deposition-open],[data-deposition-status],[data-warrant-filter],[data-warrant-open],[data-warrant-status],[data-codepenal-filter],[data-codepenal-edit],[data-codepenal-del],#btn-search-cit,#btn-reload-cit,#btn-search-veh,#btn-impound,#btn-wanted-cit,#btn-wanted-veh,#btn-new-form,#btn-rename,#btn-autolock,#btn-create-patrol,#btn-leave-patrol,#btn-bracelet-blips,#btn-rebuild-mats,#btn-codepenal-add"
    );
    if (!t) return;
    // Boutons d'action alerte : stopper le focus ligne parent
    if (t.hasAttribute("data-alert-take") || t.hasAttribute("data-alert-finish") || t.hasAttribute("data-alert-need-patrol") || t.hasAttribute("data-alert-wp") || t.hasAttribute("data-alert-clear")) {
      e.stopPropagation();
    }

    if (t.hasAttribute("data-open-mdt")) { openMdt("citizens"); return; }
    if (t.hasAttribute("data-open-mdt-page")) { openMdt(t.getAttribute("data-open-mdt-page")); return; }
    if (t.hasAttribute("data-open-app")) {
      state.mode = "app";
      state.app = t.getAttribute("data-open-app");
      state.form = null;
      render();
      return;
    }
    if (t.hasAttribute("data-open-settings")) { state.mode = "settings"; state.settingsTab = "wallpaper"; state.app = null; render(); return; }
    if (t.hasAttribute("data-set-tab")) { state.settingsTab = t.getAttribute("data-set-tab"); render(); return; }
    if (t.hasAttribute("data-wall")) {
      state.wallId = t.getAttribute("data-wall");
      saveWallId(state.wallId);
      applyWallpaper();
      render();
      return;
    }
    if (t.hasAttribute("data-to-launcher")) { state.mode = "launcher"; state.form = null; state.app = null; render(); return; }
    if (t.id === "btn-rebuild-mats") {
      state.modal = { kind: "rebuildMats" }; renderModal(); return;
    }
    if (t.id === "btn-create-patrol") {
      state.modal = { kind: "createPatrol" }; renderModal(); return;
    }
    if (t.id === "btn-leave-patrol") {
      nui("police:units:leaveUnit").then(function () { return nui("police:units:getData"); }).then(function (d) {
        state.units = (d && d.units) || [];
        state.myUnitId = d && d.myUnitId;
        render();
      });
      return;
    }
    if (t.hasAttribute("data-close-unit")) {
      state.selectedUnitId = null;
      render(); return;
    }
    if (t.hasAttribute("data-sel-unit")) {
      var nextId = t.getAttribute("data-sel-unit");
      state.selectedUnitId = String(state.selectedUnitId) === String(nextId) ? null : nextId;
      render(); return;
    }
    if (t.hasAttribute("data-perm-grade")) {
      state.selectedPermGrade = Number(t.getAttribute("data-perm-grade"));
      render();
      return;
    }
    if (t.hasAttribute("data-toggle-grade-perm")) {
      var permName = t.getAttribute("data-toggle-grade-perm");
      var gradeId = Number(t.getAttribute("data-perm-grade-id"));
      var card = (state.gradePermCards || []).find(function (c) { return Number(c.grade) === gradeId; });
      if (!card || !permName) return;
      var next = {};
      var enabledNow = false;
      (card.permissions || []).forEach(function (p) {
        if (p.name === permName) {
          p.enabled = !p.enabled;
          enabledNow = p.enabled;
        }
        next[p.name] = !!p.enabled;
      });
      render();
      nui("police:updateGradePermissions", { grade: gradeId, permissions: next }).then(function (res) {
        if (!res || res.success === false) {
          (card.permissions || []).forEach(function (p) {
            if (p.name === permName) p.enabled = !enabledNow;
          });
          state.modal = {
            kind: "info",
            title: "Permissions",
            message: (res && res.message) || "Enregistrement impossible.",
          };
          renderModal();
          return;
        }
        if (state.data && state.data.permissions && Number(state.data.playerGradeLevel) === gradeId) {
          state.data.permissions[permName] = enabledNow;
          if (permName === "manage_patrols") {
            state.canManagePatrols = enabledNow;
            state.data.canManagePatrols = enabledNow;
          }
        }
      });
      return;
    }
    if (t.hasAttribute("data-assign-unit")) {
      nui("police:units:assign", {
        unitId: Number(t.getAttribute("data-assign-unit")),
        serverId: Number(t.getAttribute("data-assign-sid")),
      }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = {
            kind: "info",
            title: "Patrouille",
            message: (res && res.message) || "Assignation impossible (permission Tablette requise).",
          };
          renderModal();
          return null;
        }
        if (res.data) applyUnitsPayload(res.data);
        return loadPageData().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-remove-member")) {
      nui("police:units:remove", {
        unitId: Number(t.getAttribute("data-remove-member")),
        serverId: Number(t.getAttribute("data-remove-sid")),
      }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = {
            kind: "info",
            title: "Patrouille",
            message: (res && res.message) || "Retrait impossible (permission Tablette requise).",
          };
          renderModal();
          return null;
        }
        if (res.data) {
          applyUnitsPayload(res.data);
          if (!state.units.some(function (u) { return String(u.id) === String(state.selectedUnitId); })) {
            state.selectedUnitId = null;
          }
        }
        return loadPageData().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-save-unit")) {
      var uid = t.getAttribute("data-save-unit");
      var stEl = host.querySelector('[data-unit-status="' + uid + '"]');
      var vehEl = host.querySelector('[data-unit-vehicle="' + uid + '"]');
      var weEl = host.querySelector('[data-unit-weapons="' + uid + '"]');
      nui("police:units:updateMeta", {
        unitId: Number(uid),
        status: stEl ? stEl.value : undefined,
        vehicle: vehEl ? vehEl.value : undefined,
        weapons: weEl ? weEl.value : undefined,
      }).then(function () { return loadPageData(); }).then(render);
      return;
    }
    if (t.hasAttribute("data-edit-mat")) {
      state.modal = {
        kind: "editMat",
        identifier: t.getAttribute("data-edit-mat"),
        name: t.getAttribute("data-mat-name"),
        current: t.getAttribute("data-mat-cur") || "",
      };
      renderModal(); return;
    }
    if (t.hasAttribute("data-del-record")) {
      state.modal = { kind: "confirmDelete", recordId: Number(t.getAttribute("data-del-record")) };
      renderModal();
      return;
    }
    if (t.hasAttribute("data-edit-record")) {
      var erid = Number(t.getAttribute("data-edit-record"));
      var rec = (state.records || []).find(function (r) { return Number(r.id) === erid; });
      if (!rec) return;
      state.modal = { kind: "editRecord", record: rec };
      renderModal(); return;
    }
    if (t.hasAttribute("data-sel-veh")) {
      var plate = t.getAttribute("data-sel-veh");
      state.vehicleSelected = (state.vehicles || []).find(function (x) { return x.plate === plate; }) || null;
      render(); return;
    }
    if (t.hasAttribute("data-rm-wanted")) {
      nui("police:removeWantedNotice", { id: Number(t.getAttribute("data-rm-wanted")) }).then(loadDashboard).then(render);
      return;
    }
    if (t.hasAttribute("data-rm-wanted-veh")) {
      nui("police:removeWantedVehicle", { id: Number(t.getAttribute("data-rm-wanted-veh")) }).then(loadDashboard).then(render);
      return;
    }
    if (t.hasAttribute("data-warrant-filter")) {
      state.warrantFilter = t.getAttribute("data-warrant-filter") || "all";
      state.warrantSelectedId = null;
      render();
      return;
    }
    if (t.hasAttribute("data-warrant-open")) {
      state.warrantSelectedId = t.getAttribute("data-warrant-open");
      render();
      return;
    }
    if (t.hasAttribute("data-warrant-status") || t.hasAttribute("data-warrant-close")) {
      var wid = Number(t.getAttribute("data-warrant-status") || t.getAttribute("data-warrant-close"));
      var wst = t.getAttribute("data-status") || "closed";
      nui("police:updateWarrantStatus", { id: wid, status: wst }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = { kind: "info", title: "Mandat", message: (res && res.message) || "Impossible de modifier le statut." };
          renderModal();
          return null;
        }
        return loadWarrantBoard().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-deposition-filter")) {
      state.depositionFilter = t.getAttribute("data-deposition-filter") || "all";
      state.depositionSelectedId = null;
      render();
      return;
    }
    if (t.hasAttribute("data-deposition-open")) {
      state.depositionSelectedId = t.getAttribute("data-deposition-open");
      if (state.page !== "depositions") {
        state.modal = { kind: "depositionView", record: (state.records || []).find(function (r) { return String(r.id) === String(state.depositionSelectedId); }) };
        renderModal();
        return;
      }
      render();
      return;
    }
    if (t.hasAttribute("data-deposition-status")) {
      var dpId = Number(t.getAttribute("data-deposition-status"));
      var dpSt = t.getAttribute("data-status") || "closed";
      nui("police:setDepositionStatus", { id: dpId, status: dpSt }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = { kind: "info", title: "Déposition", message: (res && res.message) || "Impossible de modifier le statut." };
          renderModal();
          return null;
        }
        return loadCitizenRecords().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-codepenal-filter")) {
      state.codePenalFilter = t.getAttribute("data-codepenal-filter") || "all";
      render();
      return;
    }
    if (t.id === "btn-codepenal-add") {
      state.modal = { kind: "codePenalEdit", item: null };
      renderModal();
      return;
    }
    if (t.hasAttribute("data-codepenal-edit")) {
      var cpid = Number(t.getAttribute("data-codepenal-edit"));
      var cpItem = ((state.codePenal && state.codePenal.items) || []).find(function (x) { return Number(x.id) === cpid; });
      state.modal = { kind: "codePenalEdit", item: cpItem || { id: cpid } };
      renderModal();
      return;
    }
    if (t.hasAttribute("data-codepenal-del")) {
      var cpdid = Number(t.getAttribute("data-codepenal-del"));
      state.modal = { kind: "confirmDeleteCodePenal", id: cpdid };
      renderModal();
      return;
    }
    if (t.hasAttribute("data-alert-tab")) {
      state.alertMapTab = t.getAttribute("data-alert-tab") || "all";
      render();
      return;
    }
    // Actions alerte AVANT focus ligne (sinon le parent data-alert-focus mange le clic)
    if (t.hasAttribute("data-alert-wp")) {
      var aid = Number(t.getAttribute("data-alert-wp"));
      var al = (state.alerts || []).find(function (a) { return Number(a.id) === aid; });
      if (al) {
        nui("police:mdt:setWaypoint", { x: al.x, y: al.y });
        focusAlertOnMap(al.id);
      }
      return;
    }
    if (t.hasAttribute("data-alert-need-patrol")) {
      state.modal = {
        kind: "info",
        title: "Patrouille requise",
        message: "Tu dois être dans une patrouille pour prendre une alerte. Va dans Effectifs / Dispatch pour en rejoindre ou en créer une.",
      };
      renderModal();
      return;
    }
    if (t.hasAttribute("data-alert-take")) {
      var tid = t.getAttribute("data-alert-take");
      if (state.myUnitId == null || state.myUnitId === "") {
        state.modal = {
          kind: "info",
          title: "Patrouille requise",
          message: "Tu dois être dans une patrouille pour prendre une alerte.",
        };
        renderModal();
        return;
      }
      nui("police:mdt:takeAlert", { id: Number(tid) }).then(function (res) {
        if (!res || !res.success) {
          state.modal = {
            kind: "info",
            title: "Alerte",
            message: (res && res.message) || "Impossible de prendre l'alerte.",
          };
          renderModal();
          return;
        }
        if (res.alert) {
          state.alerts = [res.alert].concat((state.alerts || []).filter(function (a) { return String(a.id) !== String(tid); }));
        }
        if (state.page === "alerts" && state._alertMap) {
          syncAlertMapMarkers();
          var listEl = document.querySelector(".mdt-plans-list");
          if (listEl) {
            var tmp = document.createElement("div");
            tmp.innerHTML = pageAlerts();
            var newList = tmp.querySelector(".mdt-plans-list");
            var newTabs = tmp.querySelector(".mdt-plans-tabs");
            if (newList && listEl.parentNode) listEl.parentNode.replaceChild(newList, listEl);
            var tabsEl = document.querySelector(".mdt-plans-tabs");
            if (newTabs && tabsEl && tabsEl.parentNode) tabsEl.parentNode.replaceChild(newTabs, tabsEl);
          } else {
            render();
          }
        } else {
          render();
        }
      });
      return;
    }
    if (t.hasAttribute("data-alert-finish") || t.hasAttribute("data-alert-clear")) {
      var acid = t.getAttribute("data-alert-finish") || t.getAttribute("data-alert-clear");
      nui("police:mdt:finishAlert", { id: Number(acid) }).then(function (res) {
        if (!res || !res.success) {
          state.modal = {
            kind: "info",
            title: "Alerte",
            message: (res && res.message) || "Seule la patrouille qui a pris l'alerte peut la terminer.",
          };
          renderModal();
          return;
        }
        state.alerts = (state.alerts || []).filter(function (a) { return String(a.id) !== String(acid); });
        if (state._alertMarkers) delete state._alertMarkers[String(acid)];
        if (state.page === "alerts" && state._alertMap) syncAlertMapMarkers();
        else render();
      });
      return;
    }
    if (t.hasAttribute("data-alert-focus")) {
      focusAlertOnMap(t.getAttribute("data-alert-focus"));
      return;
    }
    if (t.hasAttribute("data-company-focus")) {
      focusCompanyOnMap(t.getAttribute("data-company-focus"));
      return;
    }
    if (t.hasAttribute("data-map-zoom")) {
      if (state._alertMap) {
        var dir = t.getAttribute("data-map-zoom");
        if (dir === "in") state._alertMap.zoomIn();
        else state._alertMap.zoomOut();
      }
      return;
    }
    if (t.hasAttribute("data-map-recenter")) {
      nui("police:mdt:getMyCoords").then(function (c) {
        if (!c || !state._alertMap) return;
        if (state._alertMap.setPlayerMarker) state._alertMap.setPlayerMarker(c.x, c.y);
        if (state._alertMap.centerOn) state._alertMap.centerOn(c.x, c.y, true);
      });
      return;
    }
    if (t.hasAttribute("data-map-layers")) {
      state.alertMapLayer = gtaStyleId(state.alertMapLayer) === "atlas" ? "satellite" : "atlas";
      if (state._alertMap && state._alertMap.setStyle) state._alertMap.setStyle(state.alertMapLayer);
      return;
    }
    if (t.hasAttribute("data-bracelet-wp")) {
      e.stopPropagation();
      nui("police:mdt:setWaypoint", { x: Number(t.getAttribute("data-bracelet-wp")), y: Number(t.getAttribute("data-bracelet-wy")) });
      return;
    }
    if (t.hasAttribute("data-bracelet-focus")) {
      state.braceletSelectedId = t.getAttribute("data-bracelet-focus");
      state.braceletFollow = true;
      focusBraceletOnMap(state.braceletSelectedId, true);
      refreshBraceletList();
      syncBraceletMarkers();
      return;
    }
    if (t.hasAttribute("data-bracelet-follow")) {
      state.braceletFollow = !state.braceletFollow;
      render();
      return;
    }
    if (t.hasAttribute("data-bracelet-remove")) {
      e.stopPropagation();
      var remId = t.getAttribute("data-bracelet-remove");
      var remSid = t.getAttribute("data-bracelet-sid");
      var remIdent = t.getAttribute("data-bracelet-ident");
      nui("police:mdt:setBracelet", {
        status: false,
        serverId: remSid ? Number(remSid) : null,
        identifier: remIdent || null,
      }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = { kind: "info", title: "Bracelet", message: (res && res.message) || "Retrait impossible." };
          renderModal();
          return null;
        }
        if (String(state.braceletSelectedId) === String(remId)) state.braceletSelectedId = null;
        return nui("police:getBraceletPlayers");
      }).then(function (d) {
        if (!d) return;
        state.bracelets = Array.isArray(d) ? d : [];
        if (state.page === "bracelets") {
          refreshBraceletList();
          syncBraceletMarkers();
        } else render();
      });
      return;
    }
    if (t.id === "btn-bracelet-blips") {
      nui("police:toggleBraceletBlips"); return;
    }
    if (t.hasAttribute("data-toggle-pref")) {
      var pref = t.getAttribute("data-toggle-pref");
      if (pref === "darkMode") { state.darkMode = !state.darkMode; lsSet(LS_DARK, state.darkMode ? "1" : "0"); }
      if (pref === "reduceMotion") { state.reduceMotion = !state.reduceMotion; lsSet(LS_REDUCE, state.reduceMotion ? "1" : "0"); }
      if (pref === "notif") { state.notif = !state.notif; lsSet(LS_NOTIF, state.notif ? "1" : "0"); }
      render();
      return;
    }
    if (t.hasAttribute("data-note-new")) {
      createBlankNote();
      return;
    }
    if (t.hasAttribute("data-note-open")) {
      state.noteSelectedId = t.getAttribute("data-note-open");
      renderApp();
      return;
    }
    if (t.hasAttribute("data-note-pin")) {
      var pinId = t.getAttribute("data-note-pin");
      var pinNote = getNoteById(pinId);
      if (pinNote) {
        pinNote.pinned = !pinNote.pinned;
        pinNote.updated = nowStamp();
        upsertNote(pinNote);
        state.noteSelectedId = pinId;
        renderApp();
      }
      return;
    }
    if (t.hasAttribute("data-note-color")) {
      var col = t.getAttribute("data-note-color");
      var colNote = state.noteSelectedId ? getNoteById(state.noteSelectedId) : null;
      if (colNote) {
        colNote.color = col;
        colNote.updated = nowStamp();
        upsertNote(colNote);
        renderApp();
      }
      return;
    }
    if (t.hasAttribute("data-note-del")) {
      var delId = t.getAttribute("data-note-del");
      deleteNoteById(delId);
      if (String(state.noteSelectedId) === String(delId)) state.noteSelectedId = null;
      renderApp();
      return;
    }
    if (t.hasAttribute("data-del-note")) {
      var ni = Number(t.getAttribute("data-del-note"));
      var nl = loadNotes();
      if (!isNaN(ni) && nl[ni]) {
        deleteNoteById(nl[ni].id);
        render();
      }
      return;
    }
    if (t.hasAttribute("data-cal-nav")) {
      var dir = Number(t.getAttribute("data-cal-nav")) || 0;
      state.calMonth += dir;
      if (state.calMonth > 11) { state.calMonth = 0; state.calYear++; }
      if (state.calMonth < 0) { state.calMonth = 11; state.calYear--; }
      renderApp();
      return;
    }
    if (t.hasAttribute("data-cal-today")) {
      var td = new Date();
      state.calYear = td.getFullYear();
      state.calMonth = td.getMonth();
      state.calSelected = calKey(td.getFullYear(), td.getMonth(), td.getDate());
      renderApp();
      return;
    }
    if (t.hasAttribute("data-cal-day")) {
      var dayN = Number(t.getAttribute("data-cal-day"));
      state.calSelected = calKey(state.calYear, state.calMonth, dayN);
      renderApp();
      return;
    }
    if (t.hasAttribute("data-cal-add")) {
      state.modal = { kind: "calEvent", date: state.calSelected || calKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) };
      renderModal();
      return;
    }
    if (t.hasAttribute("data-cal-del")) {
      var eid = t.getAttribute("data-cal-del");
      var emap = loadCalEvents();
      var ek = state.calSelected;
      if (ek && emap[ek]) {
        emap[ek] = emap[ek].filter(function (x) { return String(x.id) !== String(eid); });
        if (!emap[ek].length) delete emap[ek];
        saveCalEvents(emap);
      }
      renderApp();
      return;
    }
    if (t.hasAttribute("data-clock-tab")) {
      state.clockTab = t.getAttribute("data-clock-tab") || "world";
      renderApp();
      return;
    }
    if (t.hasAttribute("data-sw")) {
      var swAct = t.getAttribute("data-sw");
      var sw = state._sw;
      if (swAct === "toggle") {
        if (sw.running) {
          sw.elapsed += Date.now() - sw.startedAt;
          sw.running = false;
        } else {
          sw.startedAt = Date.now();
          sw.running = true;
        }
      } else if (swAct === "lap") {
        if (sw.running) {
          sw.laps.unshift(swNow());
          if (sw.laps.length > 30) sw.laps.length = 30;
        } else {
          sw.elapsed = 0;
          sw.startedAt = 0;
          sw.laps = [];
        }
      }
      renderApp();
      return;
    }
    if (t.hasAttribute("data-timer-set")) {
      if (state._timer.running) return;
      var mins = Number(t.getAttribute("data-timer-set")) || 5;
      state._timer.totalMs = mins * 60000;
      state._timer.leftMs = state._timer.totalMs;
      renderApp();
      return;
    }
    if (t.hasAttribute("data-timer")) {
      var tAct = t.getAttribute("data-timer");
      var tm = state._timer;
      if (tAct === "toggle") {
        if (tm.running) {
          tm.leftMs = timerLeft();
          tm.running = false;
        } else if (tm.leftMs > 0) {
          tm.endsAt = Date.now() + tm.leftMs;
          tm.running = true;
        }
      } else if (tAct === "reset") {
        tm.running = false;
        tm.leftMs = tm.totalMs || 5 * 60000;
      }
      renderApp();
      return;
    }
    if (t.hasAttribute("data-alarm-toggle")) {
      var aid = t.getAttribute("data-alarm-toggle");
      var alarms = loadAlarms().map(function (a) {
        if (String(a.id) === String(aid)) a.on = !a.on;
        return a;
      });
      saveAlarms(alarms);
      renderApp();
      return;
    }
    if (t.hasAttribute("data-alarm-add")) {
      state.modal = { kind: "alarmEdit" };
      renderModal();
      return;
    }
    if (t.id === "btn-rename") { state.modal = { kind: "rename" }; renderModal(); return; }
    if (t.id === "btn-autolock") {
      var opts = ["30 s", "1 min", "2 min", "5 min", "Jamais"];
      var ix = opts.indexOf(state.autoLock);
      state.autoLock = opts[(ix + 1) % opts.length];
      lsSet(LS_LOCK, state.autoLock);
      render();
      return;
    }
    if (t.hasAttribute("data-page")) {
      state.page = t.getAttribute("data-page");
      state.selectedRecord = null;
      if (state.page === "casier") {
        state.casierFilter = "all";
        state.casierQuery = "";
        state.recordTab = "casier";
      }
      if (state.page === "intervention") {
        state.intervFilter = "all";
        state.intervQuery = "";
        state.recordTab = "intervention";
      }
      if (state.page === "arrest") {
        state.arrestFilter = "all";
        state.arrestQuery = "";
        state.recordTab = "arrest";
      }
      if (state.page === "complaints") {
        state.complaintFilter = "all";
        state.complaintQuery = "";
        state.recordTab = "complaints";
      }
      if (state.page === "depositions") {
        state.depositionFilter = "all";
        state.depositionQuery = "";
        state.recordTab = "depositions";
      }
      if (state.page === "warrants") {
        state.warrantFilter = "all";
        state.warrantQuery = "";
      }
      if (state.page === "codepenal") {
        state.codePenalFilter = "all";
        state.codePenalQuery = "";
      }
      if (state.page === "bracelets") startBraceletLive();
      else if (state.braceletTimer) { clearInterval(state.braceletTimer); state.braceletTimer = null; }
      loadPageData().then(render); return;
    }
    if (t.hasAttribute("data-clear-sel")) {
      state.selected = null;
      state.records = [];
      state.casierSelectedId = null;
      state.casierFilter = "all";
      state.casierQuery = "";
      state.casierSummary = { total: 0, active: 0, sealed: 0, minor: 0, major: 0, crime: 0, jailMonths: 0 };
      state.intervSelectedId = null;
      state.intervFilter = "all";
      state.intervQuery = "";
      state.intervSummary = { total: 0, open: 0, closed: 0, archived: 0, high: 0, normal: 0, low: 0 };
      state.arrestSelectedId = null;
      state.arrestFilter = "all";
      state.arrestQuery = "";
      state.arrestSummary = { total: 0, open: 0, closed: 0, archived: 0, jailMonths: 0 };
      state.complaintSelectedId = null;
      state.complaintFilter = "all";
      state.complaintQuery = "";
      state.complaintSummary = { total: 0, open: 0, closed: 0, archived: 0, rejected: 0 };
      state.depositionSelectedId = null;
      state.depositionFilter = "all";
      state.depositionQuery = "";
      state.depositionSummary = { total: 0, open: 0, closed: 0, archived: 0 };
      loadPageData().then(render);
      return;
    }
    if (t.hasAttribute("data-casier-filter")) {
      state.casierFilter = t.getAttribute("data-casier-filter") || "all";
      state.casierSelectedId = null;
      render();
      return;
    }
    if (t.hasAttribute("data-casier-open")) {
      state.casierSelectedId = t.getAttribute("data-casier-open");
      if (state.page !== "casier") {
        state.modal = { kind: "casierView", record: (state.records || []).find(function (r) { return String(r.id) === String(state.casierSelectedId); }) };
        renderModal();
        return;
      }
      render();
      return;
    }
    if (t.hasAttribute("data-casier-status")) {
      var csId = Number(t.getAttribute("data-casier-status"));
      var csSt = t.getAttribute("data-status") || "sealed";
      nui("police:setCasierStatus", { id: csId, status: csSt }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = { kind: "info", title: "Casier", message: (res && res.message) || "Impossible de modifier le statut." };
          renderModal();
          return null;
        }
        return loadCitizenRecords().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-interv-filter")) {
      state.intervFilter = t.getAttribute("data-interv-filter") || "all";
      state.intervSelectedId = null;
      render();
      return;
    }
    if (t.hasAttribute("data-interv-open")) {
      state.intervSelectedId = t.getAttribute("data-interv-open");
      if (state.page !== "intervention") {
        state.modal = { kind: "intervView", record: (state.records || []).find(function (r) { return String(r.id) === String(state.intervSelectedId); }) };
        renderModal();
        return;
      }
      render();
      return;
    }
    if (t.hasAttribute("data-interv-status")) {
      var isId = Number(t.getAttribute("data-interv-status"));
      var isSt = t.getAttribute("data-status") || "closed";
      nui("police:setInterventionStatus", { id: isId, status: isSt }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = { kind: "info", title: "Intervention", message: (res && res.message) || "Impossible de modifier le statut." };
          renderModal();
          return null;
        }
        return loadCitizenRecords().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-arrest-filter")) {
      state.arrestFilter = t.getAttribute("data-arrest-filter") || "all";
      state.arrestSelectedId = null;
      render();
      return;
    }
    if (t.hasAttribute("data-arrest-open")) {
      state.arrestSelectedId = t.getAttribute("data-arrest-open");
      if (state.page !== "arrest") {
        state.modal = { kind: "arrestView", record: (state.records || []).find(function (r) { return String(r.id) === String(state.arrestSelectedId); }) };
        renderModal();
        return;
      }
      render();
      return;
    }
    if (t.hasAttribute("data-arrest-status")) {
      var arId = Number(t.getAttribute("data-arrest-status"));
      var arSt = t.getAttribute("data-status") || "closed";
      nui("police:setArrestStatus", { id: arId, status: arSt }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = { kind: "info", title: "Arrestation", message: (res && res.message) || "Impossible de modifier le statut." };
          renderModal();
          return null;
        }
        return loadCitizenRecords().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-complaint-filter")) {
      state.complaintFilter = t.getAttribute("data-complaint-filter") || "all";
      state.complaintSelectedId = null;
      render();
      return;
    }
    if (t.hasAttribute("data-complaint-open")) {
      state.complaintSelectedId = t.getAttribute("data-complaint-open");
      if (state.page !== "complaints") {
        state.modal = { kind: "complaintView", record: (state.records || []).find(function (r) { return String(r.id) === String(state.complaintSelectedId); }) };
        renderModal();
        return;
      }
      render();
      return;
    }
    if (t.hasAttribute("data-complaint-status")) {
      var cpId = Number(t.getAttribute("data-complaint-status"));
      var cpSt = t.getAttribute("data-status") || "closed";
      nui("police:setComplaintStatus", { id: cpId, status: cpSt }).then(function (res) {
        if (!res || res.success === false) {
          state.modal = { kind: "info", title: "Plainte", message: (res && res.message) || "Impossible de modifier le statut." };
          renderModal();
          return null;
        }
        return loadCitizenRecords().then(render);
      });
      return;
    }
    if (t.hasAttribute("data-open-form") || t.hasAttribute("data-form") || t.id === "btn-new-form") {
      var ft = t.getAttribute("data-open-form") || t.getAttribute("data-form");
      if (!ft && RECORD_MAP[state.page]) ft = RECORD_MAP[state.page].form;
      openForm(ft); return;
    }
    if (t.id === "btn-reload-cit") { loadAllCitizens().then(render); return; }
    if (t.id === "btn-search-cit") { searchCitizens((document.getElementById("q-cit") || {}).value || "").then(render); return; }
    if (t.id === "btn-search-veh") { searchVehicles((document.getElementById("q-veh") || {}).value || "").then(render); return; }
    if (t.id === "btn-impound") { nui("police:getImpoundedVehicles").then(function (d) { state.vehicles = d || []; render(); }); return; }
    if (t.id === "btn-wanted-veh") { state.modal = { kind: "wantedVeh" }; renderModal(); return; }
    if (t.id === "btn-wanted-cit") {
      if (state.selected) { state.modal = { kind: "wantedCit", identifier: state.selected.identifier }; renderModal(); }
      else openForm("warrant");
      return;
    }
    if (t.hasAttribute("data-pick")) {
      var pickId = t.getAttribute("data-pick");
      if (state.page === "vehicles" || state.page === "alerts" || state.page === "dispatch") state.page = "citizens";
      openCitizen(pickId).then(function () {
        if (state.page !== "citizens" && !RECORD_MAP[state.page] && state.page !== "wanted") state.page = "citizens";
        render();
      }); return;
    }
    if (t.hasAttribute("data-rec-tab")) {
      state.recordTab = t.getAttribute("data-rec-tab");
      state.casierFilter = "all";
      state.casierSelectedId = null;
      state.casierQuery = "";
      state.intervFilter = "all";
      state.intervSelectedId = null;
      state.intervQuery = "";
      state.arrestFilter = "all";
      state.arrestSelectedId = null;
      state.arrestQuery = "";
      state.complaintFilter = "all";
      state.complaintSelectedId = null;
      state.complaintQuery = "";
      state.depositionFilter = "all";
      state.depositionSelectedId = null;
      state.depositionQuery = "";
      loadCitizenRecords().then(render);
      return;
    }
    if (t.hasAttribute("data-toggle-ppa")) {
      var id = t.getAttribute("data-toggle-ppa");
      nui("police:togglePPA", { identifier: id }).then(function () { return openCitizen(id); }).then(render); return;
    }
    if (t.hasAttribute("data-add-wanted")) {
      state.modal = { kind: "wantedCit", identifier: t.getAttribute("data-add-wanted") };
      renderModal(); return;
    }
  });

  host.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || !el.id) return;
    if (el.id === "q-bracelet") {
      state.braceletQuery = el.value || "";
      refreshBraceletList();
      syncBraceletMarkers();
      return;
    }
    if (el.id === "q-notes") {
      state.notesQuery = el.value || "";
      if (state.mode === "app" && state.app === "notes") renderApp();
      var againNotes = document.getElementById("q-notes");
      if (againNotes) {
        againNotes.focus();
        try { againNotes.setSelectionRange((el.value || "").length, (el.value || "").length); } catch (_) {}
      }
      return;
    }
    if (el.id === "q-plans") {
      state.plansQuery = el.value || "";
      refreshPlansCompanyList();
      syncCompanyMarkers();
      return;
    }
    if (el.id === "q-alert") {
      state.alertMapQuery = el.value || "";
      if (state.page === "alerts" && state._alertMap) {
        var listEl = document.querySelector(".mdt-plans-list");
        if (listEl) {
          var tmp = document.createElement("div");
          tmp.innerHTML = pageAlerts();
          var newList = tmp.querySelector(".mdt-plans-list");
          if (newList && listEl.parentNode) listEl.parentNode.replaceChild(newList, listEl);
        }
        syncAlertMapMarkers();
      }
      return;
    }
    if (el.id === "q-casier" || el.id === "q-interv" || el.id === "q-arrest" || el.id === "q-complaint" || el.id === "q-deposition" || el.id === "q-warrant" || el.id === "q-codepenal") {
      var sid = el.id;
      var val = el.value || "";
      var pos = el.selectionStart;
      if (sid === "q-casier") { state.casierQuery = val; state.casierSelectedId = null; }
      else if (sid === "q-interv") { state.intervQuery = val; state.intervSelectedId = null; }
      else if (sid === "q-arrest") { state.arrestQuery = val; state.arrestSelectedId = null; }
      else if (sid === "q-complaint") { state.complaintQuery = val; state.complaintSelectedId = null; }
      else if (sid === "q-deposition") { state.depositionQuery = val; state.depositionSelectedId = null; }
      else if (sid === "q-warrant") { state.warrantQuery = val; state.warrantSelectedId = null; }
      else { state.codePenalQuery = val; }
      render();
      var again = document.getElementById(sid);
      if (again) {
        again.focus();
        try { again.setSelectionRange(pos, pos); } catch (_) {}
      }
    }
  });

  host.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.preventDefault();
      if (state.modal) { state.modal = null; renderModal(); return; }
      if (state.mode === "form") { state.form = null; state.mode = "mdt"; render(); return; }
      if (state.mode === "app" || state.mode === "settings") { state.mode = "launcher"; state.app = null; render(); return; }
      nui("mdtApple:close"); return;
    }
    if (e.key === "Enter") {
      if (e.target && e.target.id === "q-cit") searchCitizens(e.target.value).then(render);
      if (e.target && e.target.id === "q-veh") searchVehicles(e.target.value).then(render);
      if (e.target && e.target.id === "q-alert") {
        state.alertMapQuery = e.target.value || "";
        render();
      }
    }
  });
  window.addEventListener("keydown", function (e) {
    if (!state.open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (state.modal) { state.modal = null; renderModal(); return; }
      if (state.mode === "form") { state.form = null; state.mode = "mdt"; render(); return; }
      if (state.mode === "app" || state.mode === "settings") { state.mode = "launcher"; state.app = null; render(); return; }
      nui("mdtApple:close");
    }
  }, true);


  function startLiveUpdates() {
    stopLiveUpdates();
    state.liveTimer = setInterval(function () {
      if (!state.open || state.mode !== "mdt") return;
      loadPageData().then(function () { if (state.open && state.mode === "mdt") render(); });
    }, 9000);
  }
  function stopLiveUpdates() {
    if (state.liveTimer) { clearInterval(state.liveTimer); state.liveTimer = null; }
    if (state.braceletTimer) { clearInterval(state.braceletTimer); state.braceletTimer = null; }
  }
  function refreshBraceletsLive() {
    return nui("police:getBraceletPlayers").then(function (d) {
      state.bracelets = Array.isArray(d) ? d : [];
      if (!state.open || state.mode !== "mdt" || state.page !== "bracelets") return;
      if (state._alertMap && state._alertMap.root && state._alertMap.root.id === "mdt-bracelet-map") {
        refreshBraceletList();
        syncBraceletMarkers();
        if (state.braceletFollow && state.braceletSelectedId) {
          focusBraceletOnMap(state.braceletSelectedId, false);
        }
      } else {
        render();
      }
    });
  }
  function startBraceletLive() {
    if (state.braceletTimer) clearInterval(state.braceletTimer);
    // Active aussi les blips monde pour un suivi permanent lié au menu métier
    nui("police:ensureBraceletBlips", { active: true });
    refreshBraceletsLive();
    state.braceletTimer = setInterval(function () {
      if (!state.open || state.mode !== "mdt" || state.page !== "bracelets") return;
      refreshBraceletsLive();
    }, 1500);
  }

  function handleMessage(d) {
    if (!d || typeof d.action !== "string") return;
    if (d.action === "mdtApple:open" || d.action === "mdtApple:data") {
      if (d.data) {
        state.data = d.data;
        if (typeof d.data.canManagePatrols === "boolean") state.canManagePatrols = d.data.canManagePatrols;
        else if (d.data.permissions) state.canManagePatrols = d.data.permissions.manage_patrols === true;
      }
      if (d.action === "mdtApple:open") {
        setOpen(true); state.mode = "launcher"; state.form = null; state.modal = null;
        loadAllCitizens(); loadOfficers(); render(); startLiveUpdates();
      } else if (state.open) render();
    } else if (d.action === "mdtApple:close") {
      stopLiveUpdates(); setOpen(false);
    } else if (d.action === "mdtApple:minimized") {
      stopLiveUpdates(); setOpen(false);
    } else if (d.action === "mdtApple:restore") {
      setOpen(true); render(); startLiveUpdates();
      if (state.mode === "mdt" && state.page === "bracelets") startBraceletLive();
    } else if (d.action === "mdtApple:searchPlate" || d.action === "nui:PolicePanel:searchPlate") {
      setOpen(true); state.mode = "mdt"; state.page = "vehicles";
      state.vehicleQuery = String((d.data && (d.data.plate || d.data)) || "");
      searchVehicles(state.vehicleQuery).then(render);
    } else if (d.action === "mdtApple:openCitizen" || d.action === "nui:PolicePanel:openCitizen") {
      setOpen(true); state.mode = "mdt"; state.page = "citizens";
      openCitizen((d.data && (d.data.identifier || d.data)) || "").then(render);
    } else if (d.action === "mdtApple:update") {
      var u = d.data || {};
      if (u.type === "citizen" && state.selected && u.identifier === state.selected.identifier) {
        openCitizen(u.identifier).then(render);
      } else if (u.type === "officers") {
        loadOfficers().then(function () { if (state.page === "officers" || state.page === "dispatch") render(); });
      } else if (u.type === "units") {
        applyUnitsPayload(u.data || {});
        if (state.page === "dispatch") render();
      } else if (u.type === "bracelets") {
        if (typeof refreshBraceletsLive === "function") refreshBraceletsLive();
        else nui("police:getBraceletPlayers").then(function (list) {
          state.bracelets = Array.isArray(list) ? list : [];
          if (state.page === "bracelets") {
            refreshBraceletList();
            syncBraceletMarkers();
          }
        });
      } else {
        loadPageData().then(render);
      }
    } else if (d.action === "mdtApple:alert") {
      if (d.data) {
        if (d.data.cleared) {
          state.alerts = (state.alerts || []).filter(function (a) { return String(a.id) !== String(d.data.id); });
        } else {
          state.alerts = [d.data].concat((state.alerts || []).filter(function (a) { return String(a.id) !== String(d.data.id); }));
        }
        if (state.page === "alerts") {
          if (state._alertMap && state._alertMap.markersEl) {
            syncAlertMapMarkers();
            var list = document.querySelector(".mdt-plans-list");
            if (list) {
              // Refresh liste sans remonter la carte (évite de perdre le zoom)
              var page = state.page;
              var mode = state.mode;
              var html = pageAlerts();
              var tmp = document.createElement("div");
              tmp.innerHTML = html;
              var newList = tmp.querySelector(".mdt-plans-list");
              var newTabs = tmp.querySelector(".mdt-plans-tabs");
              if (newList && list.parentNode) list.parentNode.replaceChild(newList, list);
              var tabs = document.querySelector(".mdt-plans-tabs");
              if (newTabs && tabs && tabs.parentNode) tabs.parentNode.replaceChild(newTabs, tabs);
              void page; void mode;
            }
          } else {
            render();
          }
        }
      }
    } else if (d.action === "mdtApple:alertCleared") {
      if (d.data && d.data.id != null) {
        state.alerts = (state.alerts || []).filter(function (a) { return String(a.id) !== String(d.data.id); });
        dismissPoliceToast(d.data.id);
        if (state.page === "alerts") {
          if (state._alertMap) syncAlertMapMarkers();
          else render();
        }
      }
    } else if (d.action === "mdtApple:policeToast") {
      showPoliceToast(d.data || {});
    } else if (d.action === "mdtApple:patrolAssigned") {
      /* toast handled by Lua */
    } else if (d.action === "mdtApple:openTool" || d.action === "nui:PolicePanel:openTool") {
      setOpen(true); openMdt("dispatch");
    }
  }

  window.addEventListener("message", function (e) { handleMessage(e.data); });
  window.__mdtAppleReady = true;
  var q = window.__mdtAppleQueue || [];
  window.__mdtAppleQueue = [];
  for (var i = 0; i < q.length; i++) handleMessage(q[i]);
})();
