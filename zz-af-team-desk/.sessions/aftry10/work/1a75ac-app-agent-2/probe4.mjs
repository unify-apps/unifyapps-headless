import { readPng, px } from "./png.mjs";

function inkRuns(img, y, th) {
  const runs = [];
  let run = null;
  for (let x = 0; x < img.width; x++) {
    const [r, g, b] = px(img, x, y);
    const ink = r < th || g < th || b < th;
    if (ink) { if (!run) run = [x, x]; else run[1] = x; }
    else if (run) { runs.push(run); run = null; }
  }
  if (run) runs.push(run);
  // merge runs closer than 8px
  const merged = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    if (last && r[0] - last[1] <= 10) last[1] = r[1];
    else merged.push([r[0], r[1]]);
  }
  return merged;
}

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  console.log("=== " + file + " " + img.width + "x" + img.height);
  const bands = [[118, 146, "header row"], [154, 183, "row1"], [191, 220, "row2"], [228, 257, "row3"]];
  for (const [y0, y1, label] of bands) {
    // union of ink columns across band
    const cols = [];
    for (let x = 0; x < img.width; x++) {
      let n = 0;
      for (let y = y0; y <= y1; y++) {
        const [r, g, b] = px(img, x, y);
        if (r < 200 || g < 200 || b < 200) n++;
      }
      cols.push(n);
    }
    const runs = [];
    let run = null;
    for (let x = 0; x < cols.length; x++) {
      if (cols[x] > 0) { if (!run) run = [x, x]; else run[1] = x; }
      else if (run) { runs.push(run); run = null; }
    }
    if (run) runs.push(run);
    const merged = [];
    for (const r of runs) {
      const last = merged[merged.length - 1];
      if (last && r[0] - last[1] <= 12) last[1] = r[1];
      else merged.push([r[0], r[1]]);
    }
    console.log("  " + label + " (" + y0 + "-" + y1 + ") ink clusters:", JSON.stringify(merged));
  }
}
