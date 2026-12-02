import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';
import fs from 'node:fs';

const WORK = '/sandbox/workspace/orbit-pizza-delivery/.sessions/orbit-pizza-delivery-app-u1/work/96ce21-app-agent-3';
const AGENT = '96ce21-app-agent-3';
const BASE = { host: 'orbit.uat.unifyapps.com', interfaceId: 'orbit-pizza-delivery', agent: AGENT };
const tools = openTools('application-builder', { cwd: '/sandbox/workspace/orbit-pizza-delivery' });

const kbGroups = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const nodes of kbGroups) {
  const res = await tools.call('get_app_builder_knowledge', { nodes, agent: AGENT, have: [] });
  console.log('KB', nodes.length, 'tokens', (res.tokens || []).length, 'omitted', JSON.stringify(res.omitted ? Object.keys(res.omitted) : []));
}
const args = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
args.host = BASE.host; args.interfaceId = BASE.interfaceId; args.agent = AGENT;
const out = await tools.call('apply_page_edits', args);
console.log('RESULT', JSON.stringify(out).slice(0, 6000));
await tools.close();
