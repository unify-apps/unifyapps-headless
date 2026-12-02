import fs from 'node:fs';
const file = process.argv[2];
const outdir = process.argv[3];
const raw = fs.readFileSync(file, 'utf8');
fs.mkdirSync(outdir, { recursive: true });
const parts = raw.split(/\n?=== ([^\n=]+) ===\n/);
fs.writeFileSync(outdir + '/00-header.json', parts[0]);
console.log('header bytes', parts[0].length);
for (let i = 1; i < parts.length; i += 2) {
  const id = parts[i];
  const body = parts[i + 1] || '';
  const name = id.trim().replace(/[\/]/g, '__');
  fs.writeFileSync(outdir + '/' + name + '.md', body);
  console.log(name, body.length);
}
