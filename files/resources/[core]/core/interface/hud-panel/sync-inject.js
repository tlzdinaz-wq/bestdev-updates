const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const srcJs = path.join(__dirname, "app.js");
const srcCss = path.join(__dirname, "panel.css");
const buildDir = path.join(root, "build", "hud-panel");
const indexPath = path.join(root, "build", "index.html");

fs.mkdirSync(buildDir, { recursive: true });
const js = fs.readFileSync(srcJs, "utf8");
const css = fs.readFileSync(srcCss, "utf8");
fs.writeFileSync(path.join(buildDir, "app.js"), js);
fs.writeFileSync(path.join(buildDir, "panel.css"), css);

let html = fs.readFileSync(indexPath, "utf8");
const ver = "v=9";

if (!html.includes("hud-panel/panel.css")) {
  html = html.replace(
    '<link rel="stylesheet" href="./skin/status-hud.css?v=9">',
    '<link rel="stylesheet" href="./skin/status-hud.css?v=9">\n    <link rel="stylesheet" href="./hud-panel/panel.css?' + ver + '">'
  );
} else {
  html = html.replace(/hud-panel\/panel\.css\?v=\d+/g, "hud-panel/panel.css?" + ver);
}

if (!html.includes("hud-panel/app.js")) {
  html = html.replace(
    '<script src="./tablet3d/tablet3d.js?v=3" defer></script>',
    '<script src="./tablet3d/tablet3d.js?v=3" defer></script>\n    <script src="./hud-panel/app.js?' + ver + '" defer></script>'
  );
} else {
  html = html.replace(/hud-panel\/app\.js\?v=\d+/g, "hud-panel/app.js?" + ver);
}

fs.writeFileSync(indexPath, html);
console.log("OK hud-panel inject", ver, "js", js.length, "css", css.length);
