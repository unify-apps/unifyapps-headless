import { readPng, px } from "./png.mjs";
import { writePng } from "./pngwrite.mjs";

const [src, factor, out] = process.argv.slice(2);
const img = readPng(src);
const f = Number(factor);
const w = Math.max(1, Math.round(img.width * f));
const h = Math.max(1, Math.round(img.height * f));
const data = Buffer.alloc(w * h * 3);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r, g, b] = px(img, Math.min(img.width - 1, Math.floor(x / f)), Math.min(img.height - 1, Math.floor(y / f)));
    const i = (y * w + x) * 3;
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
  }
}
writePng(out, w, h, data);
console.log("wrote", out, w, h);
