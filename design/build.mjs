// Packs the design draft into one file that opens without a server: node design/build.mjs
import fs from "node:fs";
const dir = new URL(".", import.meta.url), read = (f) => fs.readFileSync(new URL(f, dir), "utf8");
const page = read("index.html"), fontUrl = page.match(/https:\/\/fonts\.googleapis\.com[^"]+/)[0];
const get = async (u) => { const r = await fetch(u, { headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36" } }); if (!r.ok) throw Error(`${r.status} ${u}`); return r; };
const blocks = [...(await (await get(fontUrl)).text()).matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)].filter((m) => ["latin", "arabic"].includes(m[1])).map((m) => m[2]);
// Variable fonts repeat one file for each weight: embed each file once and give it the whole weight range.
const files = new Map();
for (const b of blocks) { const u = b.match(/url\(([^)]+)\)/)[1], w = +b.match(/font-weight: (\d+)/)[1], f = files.get(u) || { b, w: [] }; f.w.push(w); files.set(u, f); }
let fonts = "";
for (const [u, { b, w }] of files) { const d = Buffer.from(await (await get(u)).arrayBuffer()).toString("base64"); fonts += b.replace(u, `data:font/woff2;base64,${d}`).replace(/font-weight: \d+/, `font-weight: ${w.length > 1 ? Math.min(...w) + " " + Math.max(...w) : w[0]}`); }
const pics = Object.fromEntries(["spongebob", "conan", "ben", "kim"].flatMap((n) => [n, n + "-avatar"]).map((n) => [n, "data:image/webp;base64," + fs.readFileSync(new URL(`characters/${n}.webp`, dir)).toString("base64")]));
const js = read("site.js").replace("characters/${c.id}.webp", "${window.PICS[c.id]}").replace("characters/${c.id}-avatar.webp", "${window.PICS[c.id + '-avatar']}");
if (js.includes("characters/${")) throw Error("picture path not found");
const out = page.replace(/<link [^>]+googleapis[^>]+>/, "").replace(/<link [^>]+site\.css[^>]*>/, () => "<style>" + fonts + read("site.css") + "</style>").replace('<script src="site.js"></script>', () => `<script>window.PICS=${JSON.stringify(pics)};\n${js}</script>`);
if (/googleapis|site\.(css|js)"/.test(out)) throw Error("something was not packed");
fs.writeFileSync(new URL("MindEase-design.html", dir), out);
console.log(files.size, "font files;", Math.round(out.length / 1024), "KB");
