import { readPng } from "./png.mjs";
import { writePng, crop } from "./pngwrite.mjs";

const [src, x0, y0, x1, y1, scale, out] = process.argv.slice(2);
const img = readPng(src);
const c = crop(img, Number(x0), Number(y0), Number(x1), Number(y1), Number(scale || 1));
writePng(out, c.width, c.height, c.data);
console.log("wrote", out, c.width, c.height);
