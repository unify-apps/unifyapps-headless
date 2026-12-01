import { readPng, px } from "./png.mjs";

const file = process.argv[2];
const img = readPng(file);
console.log("=== " + file.split("/").pop() + " " + img.width + "x" + img.height);

function runsAt(y, x0, x1, th) {
  const runs = [];
  let run = null;
  for (let x = x0; x <= Math.min(x1, img.width - 1); x++) {
    const [r, g, b] = px(img, x, y);
    const ink = r < th || g < th || b < th;
    if (ink) { if (!run) run = [x, x]; else run[1] = x; }
    else if (run) { if (run[1] - run[0] < 60) runs.push(run); run = null; }
  }
  if (run) runs.push(run);
  return runs;
}
for (const y of [114, 120, 130, 145, 160, 175, 200, 240, 262, 275, 280, 285, 288, 290, 292, 295]) {
  console.log("y=" + y + " x1100+ :", JSON.stringify(runsAt(y, 1100, img.width - 1, 246)));
}
// color at some points
for (const [x, y] of [[1150, 130], [1300, 130], [1355, 130], [700, 130], [100, 130], [1355, 200], [700, 200], [1355, 290], [1355, 400], [1355, 600]]) {
  if (x < img.width && y < img.height) console.log("px(" + x + "," + y + ")=" + px(img, x, y).slice(0, 3).join(","));
}
