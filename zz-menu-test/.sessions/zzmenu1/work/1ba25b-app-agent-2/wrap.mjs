import fs from 'node:fs';
const file = process.argv[2];
const out = process.argv[3];
const width = Number(process.argv[4] || 160);
const raw = fs.readFileSync(file, 'utf8');
const lines = raw.split('\n');
const wrapped = [];
for (const line of lines) {
  if (line.length <= width) { wrapped.push(line); continue; }
  let rest = line;
  while (rest.length > width) {
    let cut = rest.lastIndexOf(' ', width);
    if (cut < width * 0.5) cut = width;
    wrapped.push(rest.slice(0, cut));
    rest = '    ' + rest.slice(cut + 1);
  }
  wrapped.push(rest);
}
fs.writeFileSync(out, wrapped.join('\n'));
console.log(out, wrapped.length, 'lines');
