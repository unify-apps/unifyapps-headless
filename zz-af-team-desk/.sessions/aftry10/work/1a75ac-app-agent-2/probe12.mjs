import { readPng, px } from "./png.mjs";

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  const W = img.width, H = img.height;
  // line at y=114
  let a = -1, b = -1;
  for (let x = 0; x < W; x++) {
    const [r, g, bl] = px(img, x, 114);
    if (r < 250 || g < 250 || bl < 250) { if (a < 0) a = x; b = x; }
  }
  // far-right column ink (x >= W-18)
  let farRight = 0;
  for (let x = W - 18; x < W; x++) {
    for (let y = 0; y < H; y++) {
      const [r, g, bl] = px(img, x, y);
      if (r < 250 || g < 250 || bl < 250) farRight++;
    }
  }
  // rightmost ink anywhere
  let rx = -1, ry = -1;
  for (let y = 0; y < H; y++) for (let x = W - 1; x > rx; x--) {
    const [r, g, bl] = px(img, x, y);
    if (r < 250 || g < 250 || bl < 250) { if (x > rx) { rx = x; ry = y; } break; }
  }
  // bottom-most ink row
  let by = -1;
  for (let y = H - 1; y >= 0; y--) {
    let n = 0;
    for (let x = 0; x < W; x += 2) {
      const [r, g, bl] = px(img, x, y);
      if (r < 250 || g < 250 || bl < 250) n++;
    }
    if (n > 1) { by = y; break; }
  }
  // last bright ring of the heading text (x extent at y 60..100)
  let ha = -1, hb = -1;
  for (let x = 0; x < W; x++) {
    let ink = false;
    for (let y = 55; y <= 100; y++) {
      const [r, g, bl] = px(img, x, y);
      if (r < 250 || g < 250 || bl < 250) { ink = true; break; }
    }
    if (ink) { if (ha < 0) ha = x; hb = x; }
  }
  // pagination band: find y of the "Showing" text and the pager; scan 265..300 for the rightmost ink (th 235)
  let pagerRight = -1, pagerY = -1;
  for (let y = 262; y < Math.min(H, 310); y++) {
    for (let x = W - 1; x > pagerRight; x--) {
      const [r, g, bl] = px(img, x, y);
      if (r < 240 || g < 240 || bl < 240) { if (x > pagerRight) { pagerRight = x; pagerY = y; } break; }
    }
  }
  console.log(JSON.stringify({ f: file.split("/").pop(), W, H, line114: [a, b], farRight, rx, ry, bottomY: by, heading: [ha, hb], pagerRight, pagerY }));
}
