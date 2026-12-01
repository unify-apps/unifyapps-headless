import { readPng, px } from "./png.mjs";

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  console.log("=== " + file + " size " + img.width + "x" + img.height);
  for (const y of [114, 150, 187, 224, 261]) {
    let first = -1, last = -1;
    for (let x = 0; x < img.width; x++) {
      const [r, g, b] = px(img, x, y);
      if (r < 250 || g < 250 || b < 250) { if (first < 0) first = x; last = x; }
    }
    console.log("  y=" + y + " line x from " + first + " to " + last);
  }
  // look at row band 275..300 for the pagination row content
  for (const y of [285, 290, 295]) {
    let first = -1, last = -1, runs = [], run = null;
    for (let x = 0; x < img.width; x++) {
      const [r, g, b] = px(img, x, y);
      const ink = r < 240 || g < 240 || b < 240;
      if (ink) { if (first < 0) first = x; last = x; if (!run) run = [x, x]; else run[1] = x; }
      else if (run) { runs.push(run); run = null; }
    }
    if (run) runs.push(run);
    console.log("  footer y=" + y + " ink " + first + ".." + last + " runs " + JSON.stringify(runs.slice(0, 20)));
  }
}
