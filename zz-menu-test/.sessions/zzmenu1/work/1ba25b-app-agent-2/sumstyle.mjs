import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const lines = [];
for (const s of j.styles || []) {
  const opts = s.options ? Object.entries(s.options).map(([k, v]) => k + ':' + (Array.isArray(v) ? v.map((o) => o.id).join('/') : JSON.stringify(v))).join(' | ') : '';
  const units = s.units ? JSON.stringify(s.units) : '';
  lines.push([s.key, s.valueKind, s.storedContainer, s.directions ? s.directions.join(',') : '', units, opts].join(' ~ '));
}
lines.push('NOTFOUND ' + JSON.stringify(j.notFound || null));
lines.push('COLORGROUPNAMES ' + JSON.stringify(Object.keys(j.colorGroups || {})));
lines.push('COND ' + JSON.stringify((j.styles || []).map((s) => s.key + ':' + (s.conditional ? s.conditional.editable : '?'))));
fs.writeFileSync(process.argv[3], lines.join('\n'));
console.log(lines.length, 'lines to', process.argv[3]);
