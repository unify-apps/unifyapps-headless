import fs from 'node:fs';
const raw = fs.readFileSync(process.argv[2], 'utf8');
const needle = process.argv[3];
const width = Number(process.argv[4] || 4000);
const i = raw.indexOf(needle);
console.log('index', i);
console.log(raw.slice(i, i + width));
