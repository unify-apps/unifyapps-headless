import { readPng, px } from "./png.mjs";

const a = readPng(process.argv[2]); // 1440
const b = readPng(process.argv[3]); // 1366
console.log("a", a.width, a.height, "b", b.width, b.height);
const w = Math.min(a.width, b.width);
const h = Math.min(a.height, b.height);
let diff = 0, firstDiff = null;
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r1, g1, b1] = px(a, x, y);
    const [r2, g2, b2] = px(b, x, y);
    if (Math.abs(r1 - r2) > 6 || Math.abs(g1 - g2) > 6 || Math.abs(b1 - b2) > 6) {
      diff++;
      if (!firstDiff) firstDiff = [x, y, [r1, g1, b1], [r2, g2, b2]];
    }
  }
}
console.log("diff pixels in overlap", diff, "of", w * h, "first", JSON.stringify(firstDiff));

// rightmost ink in each, per row range
function rightmost(img, y0, y1) {
  let maxX = -1;
  for (let y = y0; y <= y1; y++) for (let x = img.width - 1; x > maxX; x--) {
    const [r, g, bl] = px(img, x, y);
    if (r < 250 || g < 250 || bl < 250) { if (x > maxX) maxX = x; break; }
  }
  return maxX;
}
console.log("a rightmost ink 100..300:", rightmost(a, 100, 300), " b:", rightmost(b, 100, 300));
console.log("a bottom rows ink:", (() => { let m = -1; for (let y = a.height - 1; y > 0; y--) { let n = 0; for (let x = 0; x < a.width; x++) { const [r, g, bl] = px(a, x, y); if (r < 250 || g < 250 || bl < 250) n++; } if (n > 3) { m = y; break; } } return m; })());
console.log("b bottom rows ink:", (() => { let m = -1; for (let y = b.height - 1; y > 0; y--) { let n = 0; for (let x = 0; x < b.width; x++) { const [r, g, bl] = px(b, x, y); if (r < 250 || g < 250 || bl < 250) n++; } if (n > 3) { m = y; break; } } return m; })());
