// Cuts the white background from the supplied pictures and writes one full figure and one face per character.
import sharp from "sharp";
const at = (f) => new URL(f, import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const list = [ // id, file, white level, points inside gaps between arm and body, figure height, face square [x, y, size]
  ["spongebob", "spongebob.webp", 236, [[200, 1030], [1380, 1060]], 660, [290, 80, 1060]],
  ["conan", "conan.png", 238, [[430, 860], [526, 645]], 780, [200, 95, 460]],
  ["ben", "ben.webp", 236, [[575, 660]], 780, [550, 20, 370]],
  ["kim", "kim.png", 236, [[375, 255], [440, 270]], 780, [345, 5, 215]],
];
for (const [id, file, level, gaps, tall, [fx, fy, fs]] of list) {
  const { data: d, info: { width: w, height: h } } = await sharp(at("source/" + file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const low = (p) => Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]), lows = Uint8Array.from({ length: w * h }, (_, p) => low(p));
  const bg = new Uint8Array(w * h);
  const near = (x, y, r) => { for (let k = 0; k <= r; k++) for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { const p = (y + j) * w + x + i; if (lows[p] >= level) return p; } throw Error(`${id}: no white near ${x},${y}`); };
  const stack = [0, ...gaps.map(([x, y]) => near(x, y, 12))]; stack.forEach((p) => (bg[p] = 1));
  while (stack.length) { const p = stack.pop(), x = p % w; for (const q of [x && p - 1, x < w - 1 && p + 1, p >= w && p - w, p < w * (h - 1) && p + w]) if (q && !bg[q] && lows[q] >= level) { bg[q] = 1; stack.push(q); } }
  const o = Buffer.from(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x; if (bg[p]) { o[p * 4 + 3] = 0; continue; }
    let edge = false, dark = 255;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (bg[q]) edge = true; else dark = Math.min(dark, lows[q]); }
    if (!edge) continue;
    const a = Math.min(1, (255 - lows[p]) / Math.max(1, 255 - dark)); // soft edge: take the white back out of the colour
    for (let c = 0; c < 3; c++) o[p * 4 + c] = Math.max(0, Math.min(255, Math.round((d[p * 4 + c] - (1 - a) * 255) / Math.max(a, 0.05))));
    o[p * 4 + 3] = Math.round(a * 255);
  }
  const cut = await sharp(o, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  const fig = await sharp(await sharp(cut).trim({ threshold: 5 }).toBuffer()).resize({ height: tall, width: 590, fit: "inside" }).toBuffer({ resolveWithObject: true });
  await sharp({ create: { width: 600, height: 800, channels: 4, background: "#0000" } }).composite([{ input: fig.data, left: Math.round((600 - fig.info.width) / 2), top: 792 - fig.info.height }]).webp({ quality: 88 }).toFile(at(`${id}.webp`));
  await sharp(cut).extract({ left: fx, top: fy, width: Math.min(fs, w - fx), height: Math.min(fs, h - fy) }).resize(256, 256, { fit: "contain", background: "#0000" }).webp({ quality: 88 }).toFile(at(`${id}-avatar.webp`));
  console.log(id, fig.info.width, fig.info.height);
}
