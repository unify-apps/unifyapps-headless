import { readPng, px } from "./png.mjs";

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  // chrome rows 0..43 are dark (#1a1a1a-ish). find bright (button) pixels
  const bright = [];
  for (let x = 0; x < img.width; x++) {
    let n = 0;
    for (let y = 6; y <= 36; y++) {
      const [r, g, b] = px(img, x, y);
      if (r > 120 && g > 120 && b > 120) n++;
    }
    bright.push(n);
  }
  const runs = [];
  let run = null;
  for (let x = 0; x < bright.length; x++) {
    if (bright[x] > 0) { if (!run) run = [x, x]; else run[1] = x; }
    else if (run) { if (run[1] - run[0] > 3) runs.push(run); run = null; }
  }
  if (run) runs.push(run);
  console.log(file.split("/").pop(), img.width + "x" + img.height, "bright chrome runs:", JSON.stringify(runs));
}
