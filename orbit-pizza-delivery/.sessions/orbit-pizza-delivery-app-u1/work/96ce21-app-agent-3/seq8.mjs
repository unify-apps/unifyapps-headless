import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';
import fs from 'node:fs';
const AGENT = '96ce21-app-agent-3';
const tools = openTools('application-builder', { cwd: '/sandbox/workspace/orbit-pizza-delivery', sessionId: 'orbit-pizza-delivery-app-u1' });
const groups = JSON.parse(process.argv[2]);
for (let i = 0; i < groups.length; i++) {
  const args = { nodes: groups[i], agent: AGENT };
  if (i === 0) args.have = [];
  const kb = await tools.call('get_app_builder_knowledge', args);
  process.stderr.write('read group ' + i + ' tokens ' + (kb.tokens || []).length + '\n');
}
const args = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
args.host = 'orbit.uat.unifyapps.com'; args.interfaceId = 'orbit-pizza-delivery'; args.agent = AGENT;
try { const out = await tools.call('apply_page_edits', args); fs.writeFileSync(process.argv[4], JSON.stringify(out)); console.log('OK'); console.log(JSON.stringify(out).slice(0, 5000)); }
catch (e) { fs.writeFileSync(process.argv[4], String(e.message)); console.log('ERR', String(e.message).slice(0, 5000)); }
await tools.close();
