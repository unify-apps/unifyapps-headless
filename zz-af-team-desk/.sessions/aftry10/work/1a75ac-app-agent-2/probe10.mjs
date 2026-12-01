import { readPng, px } from "./png.mjs";

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  const y = Number(process.env.Y || 114);
  const changes = [];
  let prev = null;
  for (let x = 1200; x < img.width; x++) {
    const p = px(img, x, y).slice(0, 3).join(",");
    if (p !== prev) changes.push(x + ":" + p);
    prev = p;
  }
  // rightmost non-white on that row
  let last = -1;
  for (let x = 0; x < img.width; x++) {
    const [r, g, b] = px(img, x, y);
    if (r < 252 || g < 252 || b < 252) last = x;
  }
  console.log(img.width + "x" + img.height + " y=" + y + " lastInk=" + last + " changes>1200: " + JSON.stringify(changes));
}
