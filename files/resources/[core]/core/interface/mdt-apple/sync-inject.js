const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const srcJs = path.join(__dirname, "app.js");
const srcCss = path.join(__dirname, "apple.css");
const srcGetac = path.join(__dirname, "getac-frame.png");
const buildDir = path.join(root, "build", "mdt-apple");
const indexPath = path.join(root, "build", "index.html");

fs.mkdirSync(buildDir, { recursive: true });
const js = fs.readFileSync(srcJs, "utf8");
const css = fs.readFileSync(srcCss, "utf8");
fs.writeFileSync(path.join(buildDir, "app.js"), js);
fs.writeFileSync(path.join(buildDir, "apple.css"), css);
if (fs.existsSync(srcGetac)) {
  fs.copyFileSync(srcGetac, path.join(buildDir, "getac-frame.png"));
}

let html = fs.readFileSync(indexPath, "utf8");
const ver = "v=51";
html = html.replace(/mdt-apple\/apple\.css\?v=\d+/g, "mdt-apple/apple.css?" + ver);
html = html.replace(/mdt-apple\/app\.js\?v=\d+/g, "mdt-apple/app.js?" + ver);

function replaceTag(htmlStr, tag, id, content) {
  const open = "<" + tag + ' id="' + id + '">';
  const close = "</" + tag + ">";
  const start = htmlStr.indexOf(open);
  if (start < 0) throw new Error("missing " + id);
  const from = start + open.length;
  const end = htmlStr.indexOf(close, from);
  if (end < 0) throw new Error("missing close " + id);
  return htmlStr.slice(0, from) + "\n" + content + "\n" + htmlStr.slice(end);
}

html = replaceTag(html, "style", "mdt-apple-full", css);
html = replaceTag(html, "script", "mdt-apple-app", js);
fs.writeFileSync(indexPath, html);
console.log("OK inject", ver, "js", js.length, "css", css.length);
