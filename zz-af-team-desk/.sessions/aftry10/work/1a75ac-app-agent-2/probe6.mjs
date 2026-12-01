import { readPng, px } from "./png.mjs";

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  const regions = { chrome: [0, 43], gap: [44, 113], table: [114, 300] };
  const out = { file, width: img.width, height: img.height };
  for (const [name, [y0, y1]] of Object.entries(regions)) {
    let maxX = -1;
    for (let y = y0; y <= Math.min(y1, img.height - 1); y++) {
      for (let x = img.width - 1; x > maxX; x--) {
        const [r, g, b] = px(img, x, y);
        if (r < 248 || g < 248 || b < 248) { if (x > maxX) maxX = x; break; }
      }
    }
    out[name] = maxX;
  }
  console.log(JSON.stringify(out));
}
