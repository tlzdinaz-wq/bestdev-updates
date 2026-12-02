(function () {
  "use strict";
  var RES = (typeof GetParentResourceName === "function" && GetParentResourceName()) || "core";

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

  function rgbToHex(r, g, b) {
    function h(n) {
      n = Math.max(0, Math.min(255, Number(n) || 0));
      var s = n.toString(16);
      return s.length === 1 ? "0" + s : s;
    }
    return "#" + h(r) + h(g) + h(b);
  }
  function hexToRgb(hex) {
    var m = String(hex || "").replace("#", "").match(/^([0-9a-f]{6})$/i);
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function colorToHex(c, fallback) {
    if (typeof c === "string" && c.charAt(0) === "#") return c;
    if (c && typeof c === "object") return rgbToHex(c.r || c[1] || c[0], c.g || c[2] || c[1], c.b || c[3] || c[2]);
    if (typeof c === "string" && c.indexOf(",") >= 0) {
      var p = c.split(",");
      return rgbToHex(p[0], p[1], p[2]);
    }
    return fallback;
  }

  var THEMES = [
    { id: "neon", label: "Cristal", desc: "Barres faim / soif", kind: "bars", tone: "ice" },
    { id: "circles", label: "Orbes", desc: "Cercles faim / soif", kind: "rings", tone: "gold" },
    { id: "minimal", label: "Pulse", desc: "Lignes faim / soif", kind: "lines", tone: "rail" },
  ];
  var STATUS_SIZES = [
    { id: "sm", label: "Petit", desc: "Compact", scale: 0.82 },
    { id: "md", label: "Moyen", desc: "Standard", scale: 1 },
    { id: "lg", label: "Grand", desc: "Plus lisible", scale: 1.18 },
    { id: "xl", label: "Très grand", desc: "Max", scale: 1.36 },
  ];
  var HP_STYLES = [
    { id: "default", label: "Standard", desc: "Barres classiques" },
    { id: "wide", label: "Large", desc: "Plus épaisses" },
    { id: "slim", label: "Fin", desc: "Plus discrètes" },
  ];
  var MAP_PRESETS = [
    { id: "classic", label: "Blanc", desc: "Contour d’origine", color: "#ffffff", alpha: 70, width: 2.5, radius: 16, inset: 0 },
  ];
  var TABS = [
    { id: "eco", label: "Job & argent" },
    { id: "theme", label: "Statut" },
    { id: "display", label: "Affichage" },
    { id: "layout", label: "Positions" },
  ];

  var DEFAULT_ECO = {
    preset: "badges",
    size: "md",
    bg: "#101218",
    bgAlpha: 0,
    border: "#ffffff",
    borderAlpha: 0,
    borderWidth: 0,
    radius: 999,
    text: "#ffffff",
    label: "#ffffff",
    labelAlpha: 58,
    cash: "#7de8a8",
    bank: "#9ec4ff",
    padY: 0,
    padX: 0,
    gap: 6,
    fontSize: 14,
    layout: "row",
    showJob: true,
    showGang: true,
    showCash: true,
    showBank: true,
    shadow: 0,
    dividers: false,
  };

  var ECO_SIZES = [
    { id: "sm", label: "Petit", desc: "Compact", fontSize: 11, gap: 4, padY: 5, padX: 8, scale: 0.82 },
    { id: "md", label: "Moyen", desc: "Standard", fontSize: 14, gap: 6, padY: 8, padX: 10, scale: 1 },
    { id: "lg", label: "Grand", desc: "Plus lisible", fontSize: 16, gap: 8, padY: 10, padX: 12, scale: 1.18 },
    { id: "xl", label: "Très grand", desc: "Max", fontSize: 19, gap: 10, padY: 12, padX: 14, scale: 1.36 },
  ];

  var ECO_ICONS = {
    job: '<svg viewBox="0 0 24 24"><path d="M9 4h6a2 2 0 0 1 2 2v1h2.5A1.5 1.5 0 0 1 21 8.5v10A1.5 1.5 0 0 1 19.5 20h-15A1.5 1.5 0 0 1 3 18.5v-10A1.5 1.5 0 0 1 4.5 7H7V6a2 2 0 0 1 2-2zm0 3h6V6H9v1z"/></svg>',
    gang: '<svg viewBox="0 0 24 24"><path d="M9 11a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zm6 0a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM3.5 19c0-2.8 2.7-5 5.5-5s5.5 2.2 5.5 5v1H3.5v-1zm11 .9V20H21v-.8c0-2-1.7-3.7-4-4.3-1 .8-1.6 1.9-1.6 3.2z"/></svg>',
    cash: '<svg viewBox="0 0 24 24"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9zM12 15.2A3.2 3.2 0 1 0 12 8.8a3.2 3.2 0 0 0 0 6.4z"/></svg>',
    bank: '<svg viewBox="0 0 24 24"><path d="M12 3l9 5v2H3V8l9-5zm-7 8h2v6H5v-6zm4.5 0h2v6h-2v-6zm4.5 0h2v6h-2v-6zm4.5 0H21v6h-2.5v-6zM3 19h18v2H3v-2z"/></svg>'
  };

  var ECO_PRESETS = [
    { id: "badges", label: "Badges", desc: "Pastilles + icônes, taille auto", tone: "candy",
      eco: { preset: "badges", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#ffffff", labelAlpha: 55, cash: "#7de8a8", bank: "#9ec4ff", padY: 0, padX: 0, gap: 6, fontSize: 14, layout: "row", shadow: 0, dividers: false, showJob: true, showGang: true, showCash: true, showBank: true } },
    { id: "codem", label: "Dock", desc: "Pile verticale label / montant", tone: "mint",
      eco: { preset: "codem", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#ffffff", labelAlpha: 70, cash: "#7de8a8", bank: "#9ec4ff", padY: 0, padX: 0, gap: 6, fontSize: 14, layout: "column", shadow: 0, dividers: false, showJob: true, showGang: false, showCash: true, showBank: true } },
    { id: "wallet", label: "Portefeuille", desc: "Pile icône + montant", tone: "wire",
      eco: { preset: "wallet", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#ffffff", labelAlpha: 50, cash: "#7de8a8", bank: "#9ec4ff", padY: 0, padX: 0, gap: 6, fontSize: 14, layout: "column", shadow: 0, dividers: false, showJob: false, showGang: false, showCash: true, showBank: true } },
    { id: "sheet", label: "Fiche", desc: "Job large + cash / banque", tone: "poster",
      eco: { preset: "sheet", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#ffffff", labelAlpha: 55, cash: "#7de8a8", bank: "#9ec4ff", padY: 0, padX: 0, gap: 6, fontSize: 14, layout: "row", shadow: 0, dividers: false, showJob: true, showGang: false, showCash: true, showBank: true } },
    { id: "glass", label: "Verre", desc: "Une barre unique translucide", tone: "ice",
      eco: { preset: "glass", bg: "#12161e", bgAlpha: 78, border: "#ffffff", borderAlpha: 14, borderWidth: 1, radius: 18, text: "#ffffff", labelAlpha: 55, cash: "#7de8a8", bank: "#9ec4ff", padY: 8, padX: 10, gap: 0, fontSize: 14, layout: "row", shadow: 20, dividers: true, showJob: true, showGang: true, showCash: true, showBank: true } },
    { id: "noir", label: "Noir", desc: "Barre sombre filet doré", tone: "gold",
      eco: { preset: "noir", bg: "#100e0c", bgAlpha: 90, border: "#c9a227", borderAlpha: 40, borderWidth: 1, radius: 12, text: "#f7f1e5", labelAlpha: 55, cash: "#e8c547", bank: "#d8c9a4", padY: 9, padX: 12, gap: 0, fontSize: 14, layout: "row", shadow: 24, dividers: true, showJob: true, showGang: true, showCash: true, showBank: true } },
    { id: "slim", label: "Slim", desc: "Pastilles ultra compactes", tone: "rail",
      eco: { preset: "slim", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#ffffff", labelAlpha: 50, cash: "#7de8a8", bank: "#9ec4ff", padY: 0, padX: 0, gap: 5, fontSize: 12, layout: "row", shadow: 0, dividers: false, showJob: true, showGang: false, showCash: true, showBank: true } },
    { id: "soft", label: "Soft", desc: "Pastilles claires, look soft", tone: "ice",
      eco: { preset: "soft", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#ffffff", labelAlpha: 60, cash: "#b5ffd6", bank: "#cfe3ff", padY: 0, padX: 0, gap: 8, fontSize: 14, layout: "row", shadow: 0, dividers: false, showJob: true, showGang: true, showCash: true, showBank: true } },
    { id: "neon", label: "Neon", desc: "Contours néon cash / bank", tone: "wire",
      eco: { preset: "neon", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#e8fff4", labelAlpha: 55, cash: "#5dffb0", bank: "#6ad4ff", padY: 0, padX: 0, gap: 7, fontSize: 13, layout: "row", shadow: 0, dividers: false, showJob: true, showGang: false, showCash: true, showBank: true } },
    { id: "capsule", label: "Capsule", desc: "Gros blocs arrondis", tone: "candy",
      eco: { preset: "capsule", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#ffffff", labelAlpha: 50, cash: "#8ef0b8", bank: "#a8c8ff", padY: 0, padX: 0, gap: 8, fontSize: 15, layout: "row", shadow: 0, dividers: false, showJob: true, showGang: true, showCash: true, showBank: true } },
    { id: "terminal", label: "Terminal", desc: "Colonne mono vert terminal", tone: "mint",
      eco: { preset: "terminal", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 8, text: "#7CFFB2", labelAlpha: 70, cash: "#7CFFB2", bank: "#9EE7FF", padY: 0, padX: 0, gap: 4, fontSize: 13, layout: "column", shadow: 0, dividers: false, showJob: true, showGang: false, showCash: true, showBank: true } },
    { id: "ribbon", label: "Ruban", desc: "Bande continue sans trou", tone: "rail",
      eco: { preset: "ribbon", bg: "#12161e", bgAlpha: 82, border: "#ffffff", borderAlpha: 10, borderWidth: 1, radius: 999, text: "#ffffff", labelAlpha: 50, cash: "#7de8a8", bank: "#9ec4ff", padY: 6, padX: 6, gap: 0, fontSize: 13, layout: "row", shadow: 16, dividers: true, showJob: true, showGang: false, showCash: true, showBank: true } },
    { id: "ink", label: "Encre", desc: "Pastilles encre / papier", tone: "poster",
      eco: { preset: "ink", bg: "#000000", bgAlpha: 0, borderWidth: 0, borderAlpha: 0, radius: 999, text: "#f4efe6", labelAlpha: 55, cash: "#d4a84b", bank: "#c9b89a", padY: 0, padX: 0, gap: 6, fontSize: 13, layout: "row", shadow: 0, dividers: false, showJob: true, showGang: true, showCash: true, showBank: true } },
  ];

  var DEFAULT_MAP = {
    enabled: true,
    preset: "classic",
    shape: "rect",
    color: "#ffffff",
    alpha: 70,
    width: 2.5,
    radius: 16,
    glow: 0,
    inset: 0,
  };

  var state = { open: false, tab: "eco", data: null };

  var host = document.getElementById("hud-panel-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "hud-panel-host";
    document.body.appendChild(host);
  }

  function setOpen(v) {
    state.open = !!v;
    host.classList.toggle("open", state.open);
  }

  function merge(base, extra) {
    var out = {};
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    if (extra && typeof extra === "object") {
      Object.keys(extra).forEach(function (k) {
        if (extra[k] !== undefined && extra[k] !== null) out[k] = extra[k];
      });
    }
    return out;
  }

  function findPreset(id) {
    for (var i = 0; i < ECO_PRESETS.length; i++) {
      if (ECO_PRESETS[i].id === id) return ECO_PRESETS[i];
    }
    return ECO_PRESETS[0];
  }

  function isLoosePreset(id) {
    return /^(badges|codem|wallet|sheet|slim|soft|neon|capsule|terminal|ink)$/.test(id || "");
  }

  function isBarPreset(id) {
    return /^(glass|noir|ribbon)$/.test(id || "");
  }

  function keepEcoPreset(eco) {
    var id = (eco && eco.preset) || "badges";
    if (id === "custom") return "badges";
    for (var i = 0; i < ECO_PRESETS.length; i++) {
      if (ECO_PRESETS[i].id === id) return id;
    }
    return "badges";
  }

  function findSize(id) {
    for (var i = 0; i < ECO_SIZES.length; i++) {
      if (ECO_SIZES[i].id === id) return ECO_SIZES[i];
    }
    return ECO_SIZES[1];
  }

  function keepEcoSize(eco) {
    var id = (eco && eco.size) || "md";
    return findSize(id).id;
  }

  function applyEcoSizeValues(eco, sizeId) {
    var s = findSize(sizeId);
    eco.size = s.id;
    eco.fontSize = s.fontSize;
    eco.gap = s.gap;
    if (isBarPreset(eco.preset)) {
      eco.padY = s.padY;
      eco.padX = s.padX;
    }
    return eco;
  }

  function currentSizeId(eco) {
    var fs = Number(eco && eco.fontSize) || 14;
    var best = "md";
    var bestDist = 999;
    for (var i = 0; i < ECO_SIZES.length; i++) {
      var d = Math.abs(ECO_SIZES[i].fontSize - fs);
      if (d < bestDist) {
        bestDist = d;
        best = ECO_SIZES[i].id;
      }
    }
    return (eco && eco.size) || best;
  }

  function sizeExamplesHtml(eco) {
    var current = keepEcoSize({ size: currentSizeId(eco) });
    return '<div class="hp-size-grid">' + ECO_SIZES.map(function (s) {
      var on = current === s.id ? " on" : "";
      return '<button type="button" class="hp-size-card' + on + '" data-ecosize="' + s.id + '">' +
        '<span class="hp-size-sample" data-size="' + s.id + '"><i></i><b>12 450 $</b></span>' +
        '<span class="hp-size-name">' + s.label + "</span>" +
        '<span class="hp-size-desc">' + s.desc + " · " + s.fontSize + "px</span>" +
        "</button>";
    }).join("") + "</div>";
  }

  function ecoCss(eco) {
    var bg = hexToRgb(eco.bg) || { r: 16, g: 18, b: 24 };
    var bd = hexToRgb(eco.border) || { r: 255, g: 255, b: 255 };
    var preset = keepEcoPreset(eco);
    eco.preset = preset;
    var loose = isLoosePreset(preset);
    var bgA = Number(eco.bgAlpha) || 0;
    var sh = Number(eco.shadow) || 0;
    var bw = Number(eco.borderWidth) || 0;
    var css = {
      display: "flex",
      flexDirection: (preset === "codem" || preset === "wallet" || preset === "terminal" || eco.layout === "column") ? "column" : "row",
      alignItems: preset === "wallet" ? "flex-end" : ((preset === "codem" || preset === "terminal") ? "stretch" : "center"),
      flexWrap: (preset === "badges" || preset === "capsule" || preset === "neon") ? "wrap" : "nowrap",
      gap: (Number(eco.gap) || 6) + "px",
      padding: loose ? "0" : ((Number(eco.padY) || 0) + "px " + (Number(eco.padX) || 0) + "px"),
      borderRadius: loose ? "0" : ((Number(eco.radius) || 0) + "px"),
      background: (loose || bgA <= 0) ? "transparent" : ("rgba(" + bg.r + "," + bg.g + "," + bg.b + "," + (bgA / 100) + ")"),
      border: (loose || bw <= 0) ? "0" : (bw + "px solid rgba(" + bd.r + "," + bd.g + "," + bd.b + "," + ((Number(eco.borderAlpha) || 0) / 100) + ")"),
      boxShadow: (loose || sh <= 0) ? "none" : ("0 12px " + sh + "px rgba(0,0,0,.35)"),
      color: eco.text || "#fff",
      fontSize: (Number(eco.fontSize) || 14) + "px",
      width: "max-content",
      maxWidth: "100%",
    };
    if (preset === "codem" || preset === "terminal") {
      css.minWidth = preset === "terminal" ? "190px" : "210px";
      css.alignItems = "stretch";
    }
    if (preset === "sheet") {
      css.display = "grid";
      css.gridTemplateColumns = "auto auto";
    }
    if (preset === "glass" || preset === "noir" || preset === "ribbon") {
      css.width = "auto";
    }
    return css;
  }

  function segStyle(eco, index, total, kind) {
    var p = eco.preset || "badges";
    var parts = [
      "display:flex",
      "flex-direction:row",
      "align-items:center",
      "gap:8px",
      "width:max-content",
      "min-width:0",
      "box-sizing:border-box",
      "border-radius:999px"
    ];
    if (p === "codem") {
      parts.push("width:100%");
      parts.push("min-width:210px");
      parts.push("justify-content:space-between");
      parts.push("padding:10px 16px");
      parts.push("border:1px solid rgba(255,255,255,.1)");
      if (kind === "cash") parts.push("background:linear-gradient(90deg,rgba(40,120,70,.45),rgba(12,14,20,.65))");
      else if (kind === "bank") parts.push("background:linear-gradient(90deg,rgba(50,100,170,.42),rgba(12,14,20,.65))");
      else parts.push("background:rgba(12,14,20,.72)");
      return parts.join(";");
    }
    if (p === "wallet") {
      parts.push("padding:9px 16px");
      parts.push("border:1px solid rgba(255,255,255,.08)");
      if (kind === "cash") parts.push("background:rgba(20,28,24,.82)");
      else if (kind === "bank") parts.push("background:rgba(18,24,34,.82)");
      else parts.push("background:rgba(14,16,22,.78)");
      return parts.join(";");
    }
    if (p === "sheet") {
      parts.push("padding:8px 14px");
      if (kind === "job" || kind === "gang") {
        parts.push("grid-column:1/-1");
        parts.push("width:100%");
        parts.push("background:rgba(16,18,24,.84)");
      } else if (kind === "cash") {
        parts.push("background:linear-gradient(90deg,rgba(36,110,68,.72),rgba(18,40,28,.78))");
      } else if (kind === "bank") {
        parts.push("background:linear-gradient(90deg,rgba(40,80,140,.7),rgba(18,28,44,.78))");
      }
      return parts.join(";");
    }
    if (p === "glass") {
      parts.push("background:transparent");
      parts.push("border-radius:0");
      parts.push("padding:2px 12px");
      if (index < total - 1) parts.push("border-right:1px solid rgba(255,255,255,.12)");
      return parts.join(";");
    }
    if (p === "noir") {
      parts.push("background:transparent");
      parts.push("border-radius:0");
      parts.push("padding:2px 12px");
      if (index < total - 1) parts.push("border-right:1px solid rgba(201,162,39,.2)");
      return parts.join(";");
    }
    if (p === "slim") {
      parts.push("padding:5px 10px");
      parts.push("font-size:12px");
      if (kind === "cash") parts.push("background:rgba(24,70,45,.7)");
      else if (kind === "bank") parts.push("background:rgba(30,55,95,.7)");
      else parts.push("background:rgba(12,14,18,.8)");
      return parts.join(";");
    }
    if (p === "soft") {
      parts.push("padding:9px 15px");
      parts.push("border:1px solid rgba(255,255,255,.28)");
      if (kind === "cash") parts.push("background:rgba(90,200,140,.22)");
      else if (kind === "bank") parts.push("background:rgba(100,150,220,.22)");
      else parts.push("background:rgba(220,230,240,.16)");
      return parts.join(";");
    }
    if (p === "neon") {
      parts.push("padding:7px 13px");
      parts.push("background:rgba(4,10,12,.82)");
      if (kind === "cash") parts.push("border:1px solid rgba(93,255,176,.55);box-shadow:0 0 12px rgba(93,255,176,.18)");
      else if (kind === "bank") parts.push("border:1px solid rgba(106,212,255,.5);box-shadow:0 0 12px rgba(106,212,255,.16)");
      else parts.push("border:1px solid rgba(255,255,255,.16)");
      return parts.join(";");
    }
    if (p === "capsule") {
      parts.push("padding:11px 18px");
      parts.push("border-radius:18px");
      if (kind === "cash") parts.push("background:linear-gradient(180deg,rgba(48,130,80,.78),rgba(16,36,24,.88))");
      else if (kind === "bank") parts.push("background:linear-gradient(180deg,rgba(48,90,150,.75),rgba(16,28,44,.88))");
      else parts.push("background:linear-gradient(180deg,rgba(36,40,52,.85),rgba(14,16,22,.9))");
      return parts.join(";");
    }
    if (p === "terminal") {
      parts.push("width:100%");
      parts.push("min-width:190px");
      parts.push("justify-content:space-between");
      parts.push("padding:8px 12px");
      parts.push("border-radius:6px");
      parts.push("border:1px solid rgba(124,255,178,.18)");
      parts.push("background:rgba(4,12,8,.88)");
      parts.push("font-family:Share Tech Mono,JetBrains Mono,monospace");
      return parts.join(";");
    }
    if (p === "ribbon") {
      parts.push("background:transparent");
      parts.push("border-radius:999px");
      parts.push("padding:4px 12px");
      if (index < total - 1) parts.push("border-right:1px solid rgba(255,255,255,.1)");
      return parts.join(";");
    }
    if (p === "ink") {
      parts.push("padding:8px 14px");
      parts.push("border:1px solid rgba(212,168,75,.28)");
      if (kind === "cash") parts.push("background:rgba(36,28,16,.88)");
      else if (kind === "bank") parts.push("background:rgba(28,26,22,.88)");
      else parts.push("background:rgba(22,20,16,.9)");
      return parts.join(";");
    }
    // badges default
    parts.push("padding:8px 14px");
    if (kind === "cash") parts.push("background:linear-gradient(90deg,rgba(36,110,68,.72),rgba(18,40,28,.78))");
    else if (kind === "bank") parts.push("background:linear-gradient(90deg,rgba(40,80,140,.7),rgba(18,28,44,.78))");
    else parts.push("background:rgba(18,20,28,.84)");
    return parts.join(";");
  }

  function applyInline(el, css) {
    Object.keys(css).forEach(function (k) { el.style[k] = css[k]; });
  }

  function cssObjectToString(css) {
    return Object.keys(css).map(function (k) {
      var cssKey = k.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase(); });
      return cssKey + ":" + css[k];
    }).join(";");
  }

  function toggleRow(key, label, desc, on) {
    return '<div class="hp-row"><div class="meta"><b>' + label + "</b><span>" + desc + "</span></div>" +
      '<button type="button" class="hp-toggle' + (on ? " on" : "") + '" data-toggle="' + key + '"><i></i></button></div>';
  }

  function chips(list, current, attr) {
    return '<div class="hp-chips">' + list.map(function (item) {
      var id = item.id || item;
      var label = item.label || item;
      return '<button type="button" class="hp-chip' + (String(current) === String(id) ? " on" : "") + '" data-' + attr + '="' + id + '">' + label + "</button>";
    }).join("") + "</div>";
  }

  function slider(key, label, value, min, max, step, unit) {
    return '<div class="hp-field"><label>' + label + "<em>" + value + (unit || "") + "</em></label>" +
      '<input type="range" data-eco="' + key + '" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" value="' + value + '"/></div>';
  }
  function mapSlider(key, label, value, min, max, step, unit) {
    return '<div class="hp-field"><label>' + label + "<em>" + value + (unit || "") + "</em></label>" +
      '<input type="range" data-map="' + key + '" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" value="' + value + '"/></div>';
  }
  function colorField(attr, key, label, value) {
    return '<div class="hp-field"><label>' + label + '</label><input type="color" data-' + attr + '="' + key + '" value="' + value + '"/></div>';
  }

  function ecoSegments(eco, compact) {
    var segs = [];
    if (eco.showJob !== false) segs.push({ k: "job", v: compact ? "Mechanic" : "Mechanic (Manager)", l: "Métier" });
    if (eco.showGang !== false) segs.push({ k: "gang", v: compact ? "Ballas" : "Ballas", l: "Gang" });
    if (eco.showCash !== false) segs.push({ k: "cash", v: compact ? "$0" : "$12,450", l: "Cash" });
    if (eco.showBank !== false) segs.push({ k: "bank", v: compact ? "$8.7k" : "$84,200", l: "Bank" });
    return segs;
  }

  function labelColor(eco) {
    var lb = hexToRgb(eco.label || "#ffffff") || { r: 255, g: 255, b: 255 };
    return "rgba(" + lb.r + "," + lb.g + "," + lb.b + "," + ((Number(eco.labelAlpha) || 58) / 100) + ")";
  }

  function valueColor(eco, kind) {
    if (kind === "cash") return eco.cash || "#7de8a8";
    if (kind === "bank") return eco.bank || "#9ec4ff";
    if (eco.preset === "noir" || eco.preset === "ink") return eco.text || "#f7f1e5";
    if (eco.preset === "terminal") {
      if (kind === "cash") return eco.cash || "#7CFFB2";
      if (kind === "bank") return eco.bank || "#9EE7FF";
      return eco.text || "#7CFFB2";
    }
    return eco.text || "#fff";
  }

  function showLabel(eco) {
    return eco.preset === "codem" || eco.preset === "terminal";
  }

  function ecoPreviewHtml(eco, id) {
    var segs = ecoSegments(eco, false);
    var hideLbl = !showLabel(eco);
    return '<div class="hp-eco-live" id="' + (id || "hp-eco-preview") + '" data-preset="' + (eco.preset || "") + '" data-size="' + keepEcoSize({ size: currentSizeId(eco) }) + '">' + segs.map(function (s, i) {
      return '<div class="pe-seg pe-' + s.k + '" style="' + segStyle(eco, i, segs.length, s.k) + '">' +
        '<span class="pe-ico" style="width:15px;height:15px;display:grid;place-items:center;color:' + valueColor(eco, s.k) + '">' + (ECO_ICONS[s.k] || "") + "</span>" +
        (hideLbl ? "" : ('<small style="color:' + labelColor(eco) + '">' + s.l + "</small>")) +
        '<b style="color:' + valueColor(eco, s.k) + ((eco.preset === "codem" || eco.preset === "terminal") ? ";margin-left:auto;padding-left:18px" : "") + '">' + s.v + "</b></div>";
    }).join("") + "</div>";
  }

  function styleCardHtml(preset, currentId) {
    var eco = merge(DEFAULT_ECO, preset.eco);
    var segs = ecoSegments(eco, true);
    var hideLbl = !showLabel(eco);
    var mini = '<div class="hp-style-mini" data-preset="' + preset.id + '" style="' + cssObjectToString(ecoCss(eco)) + '">' + segs.map(function (s, i) {
      return '<div class="pe-seg pe-' + s.k + '" style="' + segStyle(eco, i, segs.length, s.k) + '">' +
        '<span class="pe-ico" style="width:12px;height:12px;display:grid;place-items:center;color:' + valueColor(eco, s.k) + '">' + (ECO_ICONS[s.k] || "") + "</span>" +
        (hideLbl ? "" : ('<small style="color:' + labelColor(eco) + ';font-size:9px">' + s.l + "</small>")) +
        '<b style="color:' + valueColor(eco, s.k) + ";font-size:10px" + ((eco.preset === "codem" || eco.preset === "terminal") ? ";margin-left:auto" : "") + '">' + s.v + "</b></div>";
    }).join("") + "</div>";

    return '<button type="button" class="hp-style-card' + (currentId === preset.id ? " on" : "") + '" data-ecopreset="' + preset.id + '">' +
      '<div class="hp-style-stage tone-' + (preset.tone || "gold") + '">' + mini + "</div>" +
      '<div class="hp-style-meta"><span class="hp-style-name">' + preset.label + "</span>" +
      '<span class="hp-style-desc">' + preset.desc + "</span></div></button>";
  }

  function pageEco(d) {
    var eco = d.eco || DEFAULT_ECO;
    var visible = !d.hideEco;
    var currentPreset = keepEcoPreset(eco);
    eco.preset = currentPreset;
    var legacy = {
      classic: "glass", nocturne: "noir", frost: "soft", opale: "soft", pills: "badges", capsules: "badges", pastilles: "badges",
      stack: "codem", ledger: "codem", colonne: "codem", minimal: "slim", signal: "slim", rail: "slim", money: "wallet", vault: "wallet", bourse: "wallet",
      cards: "sheet", tiles: "sheet", affiche: "sheet", compact: "slim", dense: "slim", filaire: "wallet", custom: "badges",
    };
    if (legacy[currentPreset]) {
      currentPreset = legacy[currentPreset];
      eco.preset = currentPreset;
    }
    var loose = isLoosePreset(currentPreset);
    var bar = isBarPreset(currentPreset);
    var presetMeta = findPreset(currentPreset);
    var tuneHint = loose
      ? "Style pastilles : tu ajustes contenu, texte et couleurs — la forme du style est figée pour éviter les bugs."
      : "Style barre : tu peux aussi régler fond, contour, padding et ombre.";

    return '<div class="hp-section"><h2>Job & argent</h2><p class="lead">Choisis un style, regarde l’aperçu, puis affine couleurs et contenu.</p>' +
      '<div class="hp-card hp-visibility' + (visible ? "" : " is-off") + '">' +
        '<div class="meta"><b>' + (visible ? "HUD Job visible" : "HUD Job masqué") + "</b>" +
          "<span>" + (visible ? "La barre métier / argent s’affiche en jeu" : "Active-la pour la voir pendant que tu personnalises") + "</span></div>" +
        '<button type="button" class="hp-toggle' + (visible ? " on" : "") + '" data-toggle="_ecoVisible"><i></i></button>' +
      "</div>" +
      '<div class="hp-stage"><span class="hp-stage-label">Aperçu live · ' + (presetMeta.label || currentPreset) + "</span>" + ecoPreviewHtml(eco) + "</div>" +
      '<div class="hp-card"><h3>Styles</h3><div class="hp-style-grid">' +
        ECO_PRESETS.map(function (p) { return styleCardHtml(p, currentPreset); }).join("") +
      "</div></div>" +
      '<div class="hp-tune' + (loose ? " is-loose" : "") + (bar ? " is-bar" : "") + '" data-eco-tune="' + currentPreset + '">' +
        '<p class="hp-tune-hint">' + tuneHint + "</p>" +
        '<div class="hp-card hp-tune-size"><h3>Taille</h3><p class="hp-mini-lead">Exemples — clique Petit / Moyen / Grand / Très grand.</p>' +
          sizeExamplesHtml(eco) +
          '<div style="height:10px"></div>' +
          slider("fontSize", "Texte fin", eco.fontSize, 10, 22, 1, "px") +
          slider("gap", "Espacement", eco.gap, 0, 20, 1, "px") +
        "</div>" +
        '<div class="hp-card"><h3>Contenu</h3>' +
          toggleRow("eco.showJob", "Métier", "Nom du job", eco.showJob !== false) +
          toggleRow("eco.showGang", "Gang / faction", "Organisation", eco.showGang !== false) +
          toggleRow("eco.showCash", "Liquide", "Cash en poche", eco.showCash !== false) +
          toggleRow("eco.showBank", "Banque", "Compte bancaire", eco.showBank !== false) +
          (bar ? toggleRow("eco.dividers", "Séparateurs", "Traits entre blocs", eco.dividers !== false) : "") +
        "</div>" +
        '<div class="hp-card"><h3>Forme</h3>' +
          (loose ? "" : chips([{ id: "row", label: "Horizontal" }, { id: "column", label: "Vertical" }], eco.layout || "row", "ecolayout") + '<div style="height:12px"></div>') +
          '<div class="hp-tune-bar-only">' +
            slider("radius", "Arrondi", eco.radius, 0, 32, 1, "px") +
            slider("padY", "Padding H", eco.padY, 0, 20, 1, "px") +
            slider("padX", "Padding L", eco.padX, 0, 24, 1, "px") +
            slider("shadow", "Ombre", eco.shadow, 0, 60, 1, "px") +
          "</div>" +
          (loose ? '<p class="hp-mini-lead">Sur ce style, la forme des pastilles reste fixe — utilise la taille ci-dessus.</p>' : "") +
        "</div>" +
        '<div class="hp-card"><h3>Couleurs</h3><div class="hp-colors">' +
          '<div class="hp-tune-bar-only">' +
            colorField("eco", "bg", "Fond", eco.bg || "#0c1018") +
            colorField("eco", "border", "Contour", eco.border || "#9aa8bc") +
          "</div>" +
          colorField("eco", "text", "Texte", eco.text || "#f4f7fb") +
          colorField("eco", "cash", "Liquide", eco.cash || "#7de8a8") +
          colorField("eco", "bank", "Banque", eco.bank || "#9ec4ff") +
        "</div>" +
          '<div style="height:8px"></div>' +
          '<div class="hp-tune-bar-only">' +
            slider("bgAlpha", "Opacité fond", eco.bgAlpha, 0, 100, 1, "%") +
            slider("borderAlpha", "Opacité contour", eco.borderAlpha, 0, 100, 1, "%") +
            slider("borderWidth", "Épaisseur", eco.borderWidth, 0, 6, 0.5, "px") +
          "</div>" +
          ((currentPreset === "codem" || currentPreset === "terminal") ? slider("labelAlpha", "Labels", eco.labelAlpha, 0, 100, 1, "%") : "") +
        "</div>" +
      "</div>" +
      '<div class="hp-actions" style="margin-top:4px"><button type="button" class="hp-btn ghost block" data-reset-eco>Réinitialiser (Badges)</button></div>' +
      "</div>";
  }

  function findStatusTheme(id) {
    id = id === "circles-v" ? "circles" : (id || "neon");
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === id) return THEMES[i];
    }
    return THEMES[0];
  }

  function findStatusSize(id) {
    for (var i = 0; i < STATUS_SIZES.length; i++) {
      if (STATUS_SIZES[i].id === id) return STATUS_SIZES[i];
    }
    return STATUS_SIZES[1];
  }

  function statusPreviewHtml(theme, orient) {
    var kind = theme.kind || "bars";
    var row = orient === "h" ? " row" : "";
    if (kind === "rings") {
      return '<div class="hp-status-mini kind-rings' + row + '" aria-hidden="true">' +
        '<span class="hp-ring hunger"></span><span class="hp-ring thirst"></span>' +
        "</div>";
    }
    if (kind === "lines") {
      return '<div class="hp-status-mini kind-lines' + row + '" aria-hidden="true">' +
        '<div class="hp-line-row"><small>Faim</small><span class="hp-line"><b class="hunger"></b></span></div>' +
        '<div class="hp-line-row"><small>Soif</small><span class="hp-line"><b class="thirst"></b></span></div>' +
        "</div>";
    }
    return '<div class="hp-status-mini kind-bars' + row + '" aria-hidden="true">' +
      '<div class="hp-bar hunger"><i></i><span>Faim</span><strong>72%</strong></div>' +
      '<div class="hp-bar thirst"><i></i><span>Soif</span><strong>54%</strong></div>' +
      "</div>";
  }

  function themeCardHtml(theme, currentId, orient) {
    return '<button type="button" class="hp-style-card hp-status-card' + (currentId === theme.id ? " on" : "") + '" data-theme="' + theme.id + '">' +
      '<div class="hp-style-stage tone-' + (theme.tone || "ice") + '">' + statusPreviewHtml(theme, orient) + "</div>" +
      '<div class="hp-style-meta"><span class="hp-style-name">' + theme.label + "</span>" +
      '<span class="hp-style-desc">' + theme.desc + "</span></div></button>";
  }

  function hpStyleCardHtml(style, currentId) {
    return '<button type="button" class="hp-style-card hp-hp-card' + (currentId === style.id ? " on" : "") + '" data-hpstyle="' + style.id + '">' +
      '<div class="hp-style-stage tone-ice"><div class="hp-hp-mini style-' + style.id + '"><i></i><i></i></div></div>' +
      '<div class="hp-style-meta"><span class="hp-style-name">' + style.label + "</span>" +
      '<span class="hp-style-desc">' + style.desc + "</span></div></button>";
  }

  function statusSizeExamplesHtml(sizeId) {
    var current = findStatusSize(sizeId).id;
    return '<div class="hp-size-grid">' + STATUS_SIZES.map(function (s) {
      var on = current === s.id ? " on" : "";
      return '<button type="button" class="hp-size-card' + on + '" data-statussize="' + s.id + '">' +
        '<span class="hp-size-sample hp-status-size-sample" data-size="' + s.id + '"><i></i><b>Faim</b></span>' +
        '<span class="hp-size-name">' + s.label + "</span>" +
        '<span class="hp-size-desc">' + s.desc + " · ×" + s.scale.toFixed(2) + "</span>" +
        "</button>";
    }).join("") + "</div>";
  }

  function mapPresetCardHtml(preset, currentId) {
    var rad = (Number(preset.radius) || 16) + "px";
    return '<button type="button" class="hp-style-card' + (currentId === preset.id ? " on" : "") + '" data-mappreset="' + preset.id + '">' +
      '<div class="hp-style-stage tone-poster"><div class="hp-map-mini" style="--mc:' + preset.color + ';--mw:' + (preset.width || 0) + 'px;--mr:' + rad + '">' +
        '<div class="hp-map-mini-roads"></div></div></div>' +
      '<div class="hp-style-meta"><span class="hp-style-name">' + preset.label + "</span>" +
      '<span class="hp-style-desc">' + preset.desc + "</span></div></button>";
  }

  function pageTheme(d) {
    var current = findStatusTheme(d.theme);
    var orient = d.statusOrient === "h" ? "h" : "v";
    return '<div class="hp-section"><h2>Statut</h2><p class="lead">Choisis un style nourriture / soif.</p>' +
      '<div class="hp-card"><h3>Style</h3><div class="hp-style-grid hp-status-grid">' +
        THEMES.map(function (t) { return themeCardHtml(t, current.id, orient); }).join("") +
      "</div></div>" +
      '<div class="hp-card"><h3>Orientation</h3>' +
        chips([
          { id: "v", label: "Vertical" },
          { id: "h", label: "Horizontal" },
        ], orient, "statusorient") +
      "</div></div>";
  }

  function pageDisplay(d) {
    return '<div class="hp-section"><h2>Affichage</h2><p class="lead">Masquer ou afficher les éléments à l’écran.</p><div class="hp-card">' +
      toggleRow("cinema", "Mode Cinéma", "Bandes noires", !!d.cinema) +
      toggleRow("hideMinimap", "Masquer Minimap", "Cache la minimap", !!d.hideMinimap) +
      toggleRow("hideHUD", "Masquer HUD statut", "Soif, faim, vie et infos", !!d.hideHUD) +
      toggleRow("hideOxygen", "Masquer Oxygène", "Cache la barre d’oxygène", !!d.hideOxygen) +
      toggleRow("hideLogo", "Masquer Logo Serveur", "Logo en haut", !!d.hideLogo) +
      toggleRow("hideIGInfo", "Masquer Informations IG", "Nom / ID", !!d.hideIGInfo) +
      toggleRow("hideVoiceChat", "Masquer Chat Vocal", "Indicateur de voix", !!d.hideVoiceChat) +
      toggleRow("_ecoVisible", "Afficher HUD Job", "Barre métier / argent", !d.hideEco) +
      toggleRow("compass", "Boussole", "Boussole en haut", !!d.compass) +
      toggleRow("doorlockDetail", "Détails portes", "Texte verrouillée / E", d.doorlockDetail !== false) +
      (d.canHideDisconnects ? toggleRow("hideDisconnects", "Masquer Déconnexions", "Staff", !!d.hideDisconnects) : "") +
      "</div></div>";
  }

  function pageLayout() {
    return '<div class="hp-section"><h2>Positions</h2><p class="lead">Déplace les interfaces à l’écran.</p><div class="hp-card"><div class="hp-actions">' +
      '<button type="button" class="hp-btn block" data-start-editor>Déplacer les interfaces</button>' +
      '<button type="button" class="hp-btn ghost block" data-reset-layout>Réinitialiser les positions</button>' +
      '</div><p class="hp-hint">La tablette se ferme pour laisser place à l’éditeur. Appuie sur G pour la réouvrir si tu l’as cachée.</p></div></div>';
  }

  function paintPreview() {
    var eco = (state.data && state.data.eco) || DEFAULT_ECO;
    if (state.tab === "eco") {
      var old = document.getElementById("hp-eco-preview");
      if (old) {
        old.outerHTML = ecoPreviewHtml(eco);
        var el = document.getElementById("hp-eco-preview");
        if (el) applyInline(el, ecoCss(eco));
      }
    }
    var map = (state.data && state.data.mapBorder) || DEFAULT_MAP;
    var mapEl = document.getElementById("hp-map-preview");
    if (mapEl) {
      var rgb = hexToRgb(map.color) || { r: 255, g: 255, b: 255 };
      var a = (Number(map.alpha) || 0) / 100;
      var shape = map.shape === "round" ? "round" : "rect";
      var rad = shape === "round" ? "50%" : ((Number(map.radius) || 16) + "px");
      mapEl.classList.toggle("is-round", shape === "round");
      mapEl.classList.remove("is-pill");
      mapEl.style.borderRadius = rad;
      mapEl.style.overflow = "hidden";
      mapEl.style.boxShadow = "none";
      if (map.enabled === false) {
        mapEl.style.outline = "none";
        mapEl.style.border = "0";
      } else {
        var bw = Number(map.width) || 0;
        mapEl.style.border = "0";
        mapEl.style.outline = bw > 0
          ? (bw + "px solid rgba(" + rgb.r + "," + rgb.g + "," + rgb.b + "," + a + ")")
          : "none";
        mapEl.style.outlineOffset = "0px";
      }
    }
  }

  function pushEco() {
    nui("hudpanel:setEcoCustom", { eco: state.data.eco });
  }
  function pushMap() {
    nui("hudpanel:setMapBorder", { mapBorder: state.data.mapBorder });
  }

  function applyEcoPreset(id) {
    var preset = findPreset(id);
    var prevSize = keepEcoSize(state.data.eco || {});
    state.data.eco = merge(DEFAULT_ECO, preset.eco);
    applyEcoSizeValues(state.data.eco, prevSize);
    pushEco();
    render();
  }

  function applyEcoSize(id) {
    state.data.eco = state.data.eco || merge(DEFAULT_ECO, {});
    state.data.eco.preset = keepEcoPreset(state.data.eco);
    applyEcoSizeValues(state.data.eco, id);
    pushEco();
    render();
  }

  function render() {
    var d = state.data || {};
    var nav = TABS.map(function (t) {
      return '<button type="button" class="' + (state.tab === t.id ? "on" : "") + '" data-tab="' + t.id + '">' + t.label + "</button>";
    }).join("");
    var page = pageEco(d);
    if (state.tab === "map") state.tab = "theme";
    if (state.tab === "theme") page = pageTheme(d);
    else if (state.tab === "display") page = pageDisplay(d);
    else if (state.tab === "layout") page = pageLayout();

    host.innerHTML =
      '<div class="hp-frame">' +
        '<div class="hp-top"><div class="hp-brand"><b>Panel HUD</b><span>Personnalise ton interface</span></div>' +
        '<div class="hp-top-actions">' +
          '<button type="button" class="hp-icon-btn" id="hp-min" title="Cacher pour voir le rendu — G pour réouvrir">−</button>' +
          '<button type="button" class="hp-icon-btn" id="hp-close" title="Fermer">✕</button>' +
        "</div></div>" +
        '<div class="hp-body"><nav class="hp-nav">' + nav + '</nav><main class="hp-main">' + page + "</main></div>" +
        '<div class="hp-homebar" aria-hidden="true"><i></i></div>' +
      "</div>";

    document.getElementById("hp-close").onclick = function () { nui("hudpanel:close"); setOpen(false); };
    var minBtn = document.getElementById("hp-min");
    if (minBtn) minBtn.onclick = function () {
      nui("hudpanel:minimize");
      setOpen(false);
    };

    host.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.onclick = function () { state.tab = btn.getAttribute("data-tab"); render(); };
    });

    host.querySelectorAll("[data-theme]").forEach(function (btn) {
      btn.onclick = function () {
        state.data.theme = btn.getAttribute("data-theme");
        nui("hudpanel:setTheme", { theme: state.data.theme });
        render();
      };
    });
    host.querySelectorAll("[data-statusorient]").forEach(function (btn) {
      btn.onclick = function () {
        state.data.statusOrient = btn.getAttribute("data-statusorient") === "h" ? "h" : "v";
        nui("hudpanel:setStatusOrient", { orient: state.data.statusOrient });
        render();
      };
    });
    host.querySelectorAll("[data-statussize]").forEach(function (btn) {
      btn.onclick = function () {
        state.data.statusSize = btn.getAttribute("data-statussize");
        nui("hudpanel:setStatusSize", { size: state.data.statusSize });
        render();
      };
    });
    host.querySelectorAll("[data-hpstyle]").forEach(function (btn) {
      btn.onclick = function () {
        state.data.hpStyle = btn.getAttribute("data-hpstyle");
        nui("hudpanel:setHPStyle", { style: state.data.hpStyle });
        render();
      };
    });
    host.querySelectorAll("[data-mapshape]").forEach(function (btn) {
      btn.onclick = function () {
        var shape = btn.getAttribute("data-mapshape") === "round" ? "round" : "rect";
        state.data.mapBorder = state.data.mapBorder || merge(DEFAULT_MAP, {});
        state.data.mapBorder.shape = shape;
        if (shape === "round") {
          state.data.mapBorder.radius = 9999;
          if (!state.data.mapBorder.width) state.data.mapBorder.width = 2;
        } else if (Number(state.data.mapBorder.radius) > 80) {
          state.data.mapBorder.radius = 16;
        }
        pushMap();
        render();
      };
    });
    host.querySelectorAll("[data-mappreset]").forEach(function (btn) {
      btn.onclick = function () {
        var id = btn.getAttribute("data-mappreset");
        var preset = null;
        for (var i = 0; i < MAP_PRESETS.length; i++) {
          if (MAP_PRESETS[i].id === id) { preset = MAP_PRESETS[i]; break; }
        }
        if (!preset) return;
        var keepShape = (state.data.mapBorder && state.data.mapBorder.shape === "round") ? "round" : "rect";
        state.data.mapBorder = merge(DEFAULT_MAP, {
          enabled: state.data.mapBorder && state.data.mapBorder.enabled !== false,
          preset: preset.id,
          shape: keepShape,
          color: preset.color,
          alpha: preset.alpha,
          width: preset.width,
          radius: keepShape === "round" ? 9999 : preset.radius,
          glow: 0,
          inset: preset.inset || 0,
        });
        pushMap();
        render();
      };
    });
    host.querySelectorAll("[data-ecolayout]").forEach(function (btn) {
      btn.onclick = function () {
        state.data.eco.layout = btn.getAttribute("data-ecolayout");
        state.data.eco.preset = keepEcoPreset(state.data.eco);
        pushEco();
        render();
      };
    });
    host.querySelectorAll("[data-ecopreset]").forEach(function (btn) {
      btn.onclick = function () {
        applyEcoPreset(btn.getAttribute("data-ecopreset"));
      };
    });
    host.querySelectorAll("[data-ecosize]").forEach(function (btn) {
      btn.onclick = function () {
        applyEcoSize(btn.getAttribute("data-ecosize"));
      };
    });

    host.querySelectorAll("[data-toggle]").forEach(function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute("data-toggle");
        var next = !btn.classList.contains("on");
        if (key === "_ecoVisible") {
          state.data.hideEco = !next;
          nui("hudpanel:toggle", { key: "hideEco", value: !next });
          render();
          return;
        }
        if (key.indexOf("eco.") === 0) {
          state.data.eco[key.slice(4)] = next;
          state.data.eco.preset = keepEcoPreset(state.data.eco);
          pushEco();
          render();
          return;
        }
        if (key.indexOf("map.") === 0) {
          state.data.mapBorder[key.slice(4)] = next;
          pushMap();
          render();
          return;
        }
        state.data[key] = next;
        nui("hudpanel:toggle", { key: key, value: next });
        render();
      };
    });

    host.querySelectorAll("[data-eco]").forEach(function (input) {
      var key = input.getAttribute("data-eco");
      if (input.type === "range") {
        input.oninput = function () {
          state.data.eco[key] = Number(input.value);
          state.data.eco.preset = keepEcoPreset(state.data.eco);
          if (key === "fontSize") state.data.eco.size = currentSizeId(state.data.eco);
          var lab = input.parentNode && input.parentNode.querySelector("em");
          if (lab) {
            var unit = (lab.textContent.match(/[%a-z]+$/i) || [""])[0];
            lab.textContent = input.value + unit;
          }
          paintPreview();
        };
        input.onchange = function () {
          state.data.eco.preset = keepEcoPreset(state.data.eco);
          if (key === "fontSize") state.data.eco.size = currentSizeId(state.data.eco);
          pushEco();
        };
      } else {
        input.oninput = function () {
          state.data.eco[key] = input.value;
          state.data.eco.preset = keepEcoPreset(state.data.eco);
          paintPreview();
          pushEco();
        };
      }
    });

    host.querySelectorAll("[data-map]").forEach(function (input) {
      var key = input.getAttribute("data-map");
      if (input.type === "range") {
        input.oninput = function () {
          state.data.mapBorder[key] = Number(input.value);
          var lab = input.parentNode && input.parentNode.querySelector("em");
          if (lab) {
            var unit = (lab.textContent.match(/[%a-z]+$/i) || [""])[0];
            lab.textContent = input.value + unit;
          }
          paintPreview();
        };
        input.onchange = function () { pushMap(); };
      } else {
        input.oninput = function () {
          state.data.mapBorder[key] = input.value;
          paintPreview();
          pushMap();
        };
      }
    });

    host.querySelectorAll("[data-color]").forEach(function (input) {
      var key = input.getAttribute("data-color");
      input.oninput = function () {
        var rgb = hexToRgb(input.value);
        if (!rgb) return;
        nui("hudpanel:setColor", { key: key, r: rgb.r, g: rgb.g, b: rgb.b, preview: true });
      };
      input.onchange = function () {
        var rgb = hexToRgb(input.value);
        if (!rgb) return;
        state.data.colors[key] = input.value;
        nui("hudpanel:setColor", { key: key, r: rgb.r, g: rgb.g, b: rgb.b, preview: false });
      };
    });

    var resetEco = host.querySelector("[data-reset-eco]");
    if (resetEco) resetEco.onclick = function () { applyEcoPreset("badges"); };
    var resetMap = host.querySelector("[data-reset-map]");
    if (resetMap) resetMap.onclick = function () {
      state.data.mapBorder = merge(DEFAULT_MAP, {});
      pushMap();
      render();
    };
    var resetColors = host.querySelector("[data-reset-colors]");
    if (resetColors) resetColors.onclick = function () {
      nui("hudpanel:resetColors").then(function (res) {
        if (res && res.colors) state.data.colors = res.colors;
        render();
      });
    };
    var startEditor = host.querySelector("[data-start-editor]");
    if (startEditor) startEditor.onclick = function () {
      nui("hudpanel:startEditor");
      setOpen(false);
    };
    var resetLayout = host.querySelector("[data-reset-layout]");
    if (resetLayout) resetLayout.onclick = function () { nui("hudpanel:resetLayout"); };

    paintPreview();
  }

  function normalizeState(raw) {
    raw = raw || {};
    var colors = raw.colors || {};
    var eco = merge(DEFAULT_ECO, raw.eco || {});
    var legacy = {
      classic: "glass", nocturne: "noir", frost: "soft", opale: "soft", pills: "badges", capsules: "badges", pastilles: "badges",
      stack: "codem", ledger: "codem", colonne: "codem", minimal: "slim", signal: "slim", rail: "slim", money: "wallet", vault: "wallet", bourse: "wallet",
      cards: "sheet", tiles: "sheet", affiche: "sheet", compact: "slim", dense: "slim", filaire: "wallet", custom: "badges",
    };
    if (!eco.preset) eco.preset = "badges";
    else if (legacy[eco.preset]) eco.preset = legacy[eco.preset];
    eco.preset = keepEcoPreset(eco);
    eco.size = keepEcoSize(eco);
    if (!eco.fontSize) applyEcoSizeValues(eco, eco.size);
    var theme = raw.theme || "neon";
    if (theme === "circles-v") theme = "circles";
    if (theme !== "neon" && theme !== "circles" && theme !== "minimal") theme = "neon";
    return {
      theme: theme,
      statusOrient: raw.statusOrient === "h" ? "h" : "v",
      statusSize: findStatusSize(raw.statusSize || "md").id,
      hpStyle: raw.hpStyle || "default",
      colors: {
        hunger: colorToHex(colors.hunger, "#e0b84b"),
        thirst: colorToHex(colors.thirst, "#5aa7e6"),
        oxygen: colorToHex(colors.oxygen, "#4fc3f7"),
      },
      cinema: !!raw.cinema,
      hideMinimap: !!raw.hideMinimap,
      hideHUD: !!raw.hideHUD,
      hideOxygen: !!raw.hideOxygen,
      hideLogo: !!raw.hideLogo,
      hideIGInfo: !!raw.hideIGInfo,
      hideVoiceChat: !!raw.hideVoiceChat,
      hideEco: !!raw.hideEco,
      compass: !!raw.compass,
      doorlockDetail: raw.doorlockDetail !== false,
      canHideDisconnects: !!raw.canHideDisconnects,
      hideDisconnects: !!raw.hideDisconnects,
      eco: eco,
      mapBorder: merge(DEFAULT_MAP, raw.mapBorder),
    };
  }

  window.addEventListener("message", function (e) {
    var d = e.data || {};
    if (d.action === "hudpanel:open") {
      state.data = normalizeState(d.data);
      state.tab = "eco";
      setOpen(true);
      render();
    } else if (d.action === "hudpanel:close" || d.action === "hudpanel:minimized") {
      setOpen(false);
    } else if (d.action === "hudpanel:restore") {
      setOpen(true);
      render();
    } else if (d.action === "hudpanel:sync" && state.open) {
      state.data = normalizeState(d.data);
      render();
    }
  });

  window.addEventListener("keydown", function (e) {
    if (!state.open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      nui("hudpanel:close");
      setOpen(false);
    }
  }, true);
})();
