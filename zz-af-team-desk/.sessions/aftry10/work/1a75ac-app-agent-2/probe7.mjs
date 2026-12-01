import { readPng, px } from "./png.mjs";

function maxInk(img, y0, y1, th = 250) {
  let m = -1;
  for (let y = y0; y <= Math.min(y1, img.height - 1); y++) {
    for (let x = img.width - 1; x > m; x--) {
      const [r, g, b] = px(img, x, y);
      if (r < th || g < th || b < th) { if (x > m) m = x; break; }
    }
  }
  return m;
}

function minInk(img, y0, y1, th = 250) {
  let m = img.width;
  for (let y = y0; y <= Math.min(y1, img.height - 1); y++) {
    for (let x = 0; x < m; x++) {
      const [r, g, b] = px(img, x, y);
      if (r < th || g < th || b < th) { if (x < m) m = x; break; }
    }
  }
  return m;
}

for (const file of process.argv.slice(2)) {
  const img = readPng(file);
  const out = { file: file.split("/").pop(), w: img.width, h: img.height };
  // chrome: find white-ish button region on dark bar -> use dark bar boundary
  out.chromeMax = maxInk(img, 5, 40);
  out.chromeMin = minInk(img, 5, 40);
  out.headingMax = maxInk(img, 55, 100);
  out.headingMin = minInk(img, 55, 100);
  out.gridMax = maxInk(img, 114, 262);
  out.pagerMax = maxInk(img, 270, 300);
  out.bodyEnd = (() => {
    // rightmost column x whose pixels in 50..300 are page background (not white 255)
    for (let x = img.width - 1; x >= 0; x--) {
      let n = 0;
      for (let y = 50; y < Math.min(300, img.height); y++) {
        const [r, g, b] = px(img, x, y);
        if (!(r === 255 && g === 255 && b === 255)) n++;
      }
      if (n > 100) return x;
    }
    return -1;
  })();
  console.log(JSON.stringify(out));
}
