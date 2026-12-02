import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';
import fs from 'node:fs';
const AGENT = '96ce21-app-agent-3';
const tools = openTools('application-builder', { cwd: '/sandbox/workspace/orbit-pizza-delivery' });
const kb = await tools.call('get_app_builder_knowledge', { nodes: JSON.parse(process.argv[2]), agent: AGENT, have: [] });
console.log('KB tokens', (kb.tokens || []).join(','));
console.log('omitted', JSON.stringify(kb.omitted && kb.omitted.budget ? kb.omitted.budget.nodes.map(n => n.id) : []));
const args = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
args.host = 'orbit.uat.unifyapps.com'; args.interfaceId = 'orbit-pizza-delivery'; args.agent = AGENT;
if (process.argv[5]) args.expectedVersions = { 'e_6b0fdb04f778261c3901377d': Number(process.argv[5]) };
try { const out = await tools.call('apply_page_edits', args); console.log('RESULT', JSON.stringify(out).slice(0, 6000)); }
catch (e) { console.log('ERR', String(e.message).slice(0, 6000)); }
await tools.close();
