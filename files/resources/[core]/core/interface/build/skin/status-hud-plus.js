(function () {
  var root = document.documentElement

  function applyOrient(orient) {
    orient = orient === "h" ? "h" : "v"
    root.setAttribute("data-hud-orient", orient)
  }

  function syncFromThemeClass() {
    var wrap = document.querySelector(".status-hud-wrapper")
    if (!wrap) return
    var m = /status-hud--([a-z0-9-]+)/.exec(wrap.className)
    if (!m) return
    var theme = m[1]
    root.setAttribute("data-hud-theme", theme)
    // Ne pas écraser le choix joueur : circles-v = vertical, circles = horizontal.
    if (theme === "circles-v") applyOrient("v")
    else if (theme === "circles") applyOrient("h")
  }

  var queued = false
  function queue() {
    if (queued) return
    queued = true
    setTimeout(function () {
      queued = false
      syncFromThemeClass()
    }, 16)
  }

  window.addEventListener("message", function (e) {
    var d = e && e.data
    if (!d || !d.action) return
    if (d.action === "nui:StatusHUD:orient") {
      applyOrient(d.data)
      return
    }
    if (d.action === "nui:StatusHUD:theme") {
      // Thème reçu : sync après paint React
      setTimeout(syncFromThemeClass, 30)
      return
    }
  })

  new MutationObserver(queue).observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  })

  applyOrient(root.getAttribute("data-hud-orient") || "v")
  queue()
})()
