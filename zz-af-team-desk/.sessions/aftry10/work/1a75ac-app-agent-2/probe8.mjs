import { readPng, px } from "./png.mjs";

function topBorderExtent(img, y) {
  let first = -1, last = -1;
  for (let x = 0; x < img.width; x++) {
    const [r, g, b] = px(img, x, y);
    if (r < 250 || g < 250 || b < 250) { if (first < 0) first = x; last = x; }
  }
  return [first, last];
}

function vlines(img, y0, y1) {
  const xs = [];
  for (let x = 0; x < img.width; x++) {
    let n = 0;
    for (let y = y0; y <= y1; y++) {
      const [r, g, b] = px(img, x, y);
      if (r < 250 || g < 250 || b < 250) n++;
    }
    if (n >= (y1 - y0 + 1) * 0.85) xs.push(x);
  }
  const groups = [];
  let cur = null;
  for (const x of xs) {
    if (cur && x - cur[cur.length - 1] <= 1) cur.push(x);
    else { cur = [x]; groups.push(cur); }
  }
  return groups.map((g) => (g[0] + g[g.length - 1]) / 2);
}

function pagerExtent(img) {
  // find the row band of the pager: below the table bottom border. search y 270..305 for ink
  let maxX = -1, band = null;
  for (let y = 265; y < Math.min(img.height, 310); y++) {
    let cnt = 0, first = -1, last = -1;
    for (let x = 400; x < img.width; x++) {
      const [r, g, b] = px(img, x, y);
      if (r < 235 || g < 235 || b < 235) { cnt++; if (first < 0) first = x; last = x; }
    }
    if (cnt > 0) { if (last > maxX) { maxX = last; band = y; } }
  }
  return [maxX, band];
}

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  const top = topBorderExtent(img, 114);
  const vl = vlines(img, 118, 258);
  const pg = pagerExtent(img);
  console.log(JSON.stringify({ f: file.split("/").pop(), w: img.width, top, vlines: vl, pagerRight: pg[0], pagerBand: pg[1] }));
}
