import { readPng, px } from "./png.mjs";

const a = readPng(process.argv[2]);
const b = readPng(process.argv[3]);
const w = Math.min(a.width, b.width);
const h = Math.min(a.height, b.height);
// row and column diff histograms
const rows = new Array(h).fill(0);
const cols = new Array(w).fill(0);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const [r1, g1, b1] = px(a, x, y);
    const [r2, g2, b2] = px(b, x, y);
    if (Math.abs(r1 - r2) > 6 || Math.abs(g1 - g2) > 6 || Math.abs(b1 - b2) > 6) { rows[y]++; cols[x]++; }
  }
}
// group rows with diff
function groups(arr, min) {
  const out = [];
  let run = null;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] > min) { if (!run) run = [i, i, 0]; run[1] = i; run[2] += arr[i]; }
    else if (run) { out.push(run); run = null; }
  }
  if (run) out.push(run);
  return out;
}
console.log("diff row bands:", JSON.stringify(groups(rows, 0)));
console.log("diff col bands:", JSON.stringify(groups(cols, 0)));
