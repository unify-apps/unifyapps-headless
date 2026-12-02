import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';
import fs from 'node:fs';
const AGENT = '96ce21-app-agent-3';
const tools = openTools('application-builder', { cwd: '/sandbox/workspace/orbit-pizza-delivery' });
const nodes = JSON.parse(process.argv[2]);
for (const n of nodes) {
  await tools.call('get_app_builder_knowledge', { nodes: [n], agent: AGENT, have: [] });
  process.stderr.write('read ' + n + '\n');
}
const args = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
args.host = 'orbit.uat.unifyapps.com'; args.interfaceId = 'orbit-pizza-delivery'; args.agent = AGENT;
try {
  const out = await tools.call('apply_page_edits', args);
  const text = JSON.stringify(out);
  fs.writeFileSync(process.argv[4], text);
  console.log('RESULT_LEN', text.length);
  console.log(text.slice(0, 5000));
} catch (e) { const m = String(e.message); fs.writeFileSync(process.argv[4], m); console.log('ERR_LEN', m.length); console.log(m.slice(0, 5000)); }
await tools.close();
