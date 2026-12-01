import { readPng, px } from "./png.mjs";

const file = process.argv[2];
const img = readPng(file);
console.log("size", img.width, img.height, "ch", img.channels);

const TH = Number(process.argv[3] || 250);
const rp = [];
for (let y = 0; y < img.height; y++) {
  let n = 0;
  for (let x = 0; x < img.width; x++) {
    const [r, g, b] = px(img, x, y);
    if (r < TH || g < TH || b < TH) n++;
  }
  rp.push(n);
}
const hlines = [];
let run = null;
for (let y = 0; y < img.height; y++) {
  if (rp[y] > img.width * 0.7) { if (!run) run = [y, y]; else run[1] = y; }
  else if (run) { hlines.push(run); run = null; }
}
if (run) hlines.push(run);
console.log("horizontal lines:", JSON.stringify(hlines));

// vertical extent of the table: pick a row band and find columns
function colGroups(y0, y1) {
  const cols = [];
  for (let x = 0; x < img.width; x++) {
    let n = 0;
    for (let y = y0; y <= y1; y++) {
      const [r, g, b] = px(img, x, y);
      if (r < TH || g < TH || b < TH) n++;
    }
    cols.push(n);
  }
  const h = y1 - y0 + 1;
  const xs = [];
  for (let x = 0; x < cols.length; x++) if (cols[x] >= h * 0.9) xs.push(x);
  const groups = [];
  let cur = null;
  for (const x of xs) {
    if (cur && x - cur[cur.length - 1] <= 1) cur.push(x);
    else { cur = [x]; groups.push(cur); }
  }
  return groups.map((g) => (g[0] + g[g.length - 1]) / 2);
}

for (const [i, hl] of hlines.entries()) {
  if (i < hlines.length - 1) {
    const y0 = hl[1] + 2, y1 = hlines[i + 1][0] - 2;
    if (y1 > y0) console.log("band", y0, y1, "vertical lines at x:", JSON.stringify(colGroups(y0, y1)));
  }
}
