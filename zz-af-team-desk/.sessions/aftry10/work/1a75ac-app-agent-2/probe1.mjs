import { readPng, px } from "./png.mjs";

function colProfile(img, y0, y1) {
  // for each x, count pixels notably darker than white
  const out = [];
  for (let x = 0; x < img.width; x++) {
    let n = 0;
    for (let y = y0; y <= y1; y++) {
      const [r, g, b] = px(img, x, y);
      if (r < 240 || g < 240 || b < 240) n++;
    }
    out.push(n);
  }
  return out;
}

function lines(img, y0, y1, minFrac) {
  const prof = colProfile(img, y0, y1);
  const h = y1 - y0 + 1;
  const xs = [];
  for (let x = 0; x < prof.length; x++) if (prof[x] / h >= minFrac) xs.push(x);
  // group
  const groups = [];
  let cur = null;
  for (const x of xs) {
    if (cur && x - cur[cur.length - 1] <= 1) cur.push(x);
    else { cur = [x]; groups.push(cur); }
  }
  return groups.map((g) => ({ from: g[0], to: g[g.length - 1] }));
}

const file = process.argv[2];
const img = readPng(file);
console.log("size", img.width, img.height, "ch", img.channels);

// find rows that are mostly non-white -> horizontal lines (grid lines)
function rowProfile() {
  const out = [];
  for (let y = 0; y < img.height; y++) {
    let n = 0;
    for (let x = 0; x < img.width; x++) {
      const [r, g, b] = px(img, x, y);
      if (r < 240 || g < 240 || b < 240) n++;
    }
    out.push(n);
  }
  return out;
}
const rp = rowProfile();
const hlines = [];
let run = null;
for (let y = 0; y < img.height; y++) {
  if (rp[y] > img.width * 0.8) { if (!run) run = [y, y]; else run[1] = y; }
  else if (run) { hlines.push(run); run = null; }
}
if (run) hlines.push(run);
console.log("long horizontal lines (y ranges):", JSON.stringify(hlines));
