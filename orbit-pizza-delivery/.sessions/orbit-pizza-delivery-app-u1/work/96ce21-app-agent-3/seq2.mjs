import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';
import fs from 'node:fs';
const AGENT = '96ce21-app-agent-3';
const tools = openTools('application-builder', { cwd: '/sandbox/workspace/orbit-pizza-delivery' });
const nodes = JSON.parse(process.argv[2]);
for (let i = 0; i < nodes.length; i += 3) {
  const res = await tools.call('get_app_builder_knowledge', { nodes: nodes.slice(i, i + 3), agent: AGENT, have: [] });
  const om = res.omitted && res.omitted.budget ? res.omitted.budget.nodes.map(n => n.id) : [];
  console.log('KB', JSON.stringify(nodes.slice(i, i + 3)), 'omitted', JSON.stringify(om));
}
const args = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
args.host = 'orbit.uat.unifyapps.com'; args.interfaceId = 'orbit-pizza-delivery'; args.agent = AGENT;
const out = await tools.call('apply_page_edits', args);
console.log('RESULT', JSON.stringify(out).slice(0, 7000));
await tools.close();
