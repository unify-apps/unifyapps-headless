import { readPng, px } from "./png.mjs";

const img = readPng(process.argv[2]);
console.log("size", img.width, img.height);
const y = Number(process.argv[3] || 130);
let prev = null;
for (let x = 0; x < img.width; x++) {
  const p = px(img, x, y).slice(0, 3).join(",");
  if (p !== prev) console.log("x=" + x + " -> " + p);
  prev = p;
}
