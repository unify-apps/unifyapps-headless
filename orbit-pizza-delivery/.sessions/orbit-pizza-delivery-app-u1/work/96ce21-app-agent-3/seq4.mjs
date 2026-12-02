import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';
import fs from 'node:fs';
const AGENT = '96ce21-app-agent-3';
const tools = openTools('application-builder', { cwd: '/sandbox/workspace/orbit-pizza-delivery' });
const nodes = JSON.parse(process.argv[2]);
for (const n of nodes) {
  const res = await tools.call('get_app_builder_knowledge', { nodes: [n], agent: AGENT, have: [] });
  const om = res.omitted && res.omitted.budget ? res.omitted.budget.nodes.map(x => x.id) : [];
  console.log('KB', n, 'ok', res.ok, 'omitted', JSON.stringify(om));
}
const args = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
args.host = 'orbit.uat.unifyapps.com'; args.interfaceId = 'orbit-pizza-delivery'; args.agent = AGENT;
try {
  const out = await tools.call('apply_page_edits', args);
  console.log('RESULT', JSON.stringify(out).slice(0, 7000));
} catch (e) { console.log('ERR', String(e.message).slice(0, 7000)); }
await tools.close();
