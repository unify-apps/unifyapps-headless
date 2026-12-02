// One process, one bridge: read the sheets the write needs, then send the
// write. The bridge keeps the sheet tokens per agent name in memory only, so a
// read and the write it unlocks must share one process and one bridge.
//
//   node do-build.mjs <server> <sheetBatchesJson> <stepsJson>
//
// sheetBatchesJson: [[ "<sheet id>", ... ], ...]  — read in order, each batch's
//   leftovers asked again automatically.
// stepsJson: { pageId, steps: [...] }  — sent as one apply_page_edits call.
import fs from 'node:fs';

const [server, batchesFile, stepsFile] = process.argv.slice(2);
const tools = await import(process.env.R + '/scripts/tool-calls.mjs');
const client = tools.openTools(server, {
  cwd: process.cwd(),
  sessionId: process.env.CLAUDE_CODE_SESSION_ID,
});
const AGENT = '0135e7-app-agent-3';
const out = (o) => console.log(JSON.stringify(o));

const onlySheets = process.env.SHEETS_ONLY === '1';
const HOST = process.env.UA_HOST_URL ?? 'https://orbit.uat.unifyapps.com';
const INTERFACE = process.env.UA_INTERFACE ?? 'orbit-pizza-delivery';

for (const batch of JSON.parse(fs.readFileSync(batchesFile, 'utf8'))) {
  let nodes = batch;
  for (let round = 0; round < 5 && nodes.length; round += 1) {
    let value;
    try {
      value = await client.call('get_app_builder_knowledge', {
        agent: AGENT,
        nodes,
        ...(round === 0 ? { have: [] } : {}),
      });
    } catch (error) {
      out({ read: nodes, ok: false, error: error.message });
      break;
    }
    const raw = value?.omitted?.budget?.nodes ?? value?.omitted;
    const still = Array.isArray(raw) ? raw.map((n) => (typeof n === 'string' ? n : n.id)) : [];
    out({ read: nodes, ok: true, tokens: value?.tokens ?? [], omitted: still });
    nodes = still;
  }
}

if (!onlySheets) {
  const args = JSON.parse(fs.readFileSync(stepsFile, 'utf8'));
  try {
    const value = await client.call('apply_page_edits', { host: HOST, interfaceId: INTERFACE, agent: AGENT, ...args });
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    out({ write: 'apply_page_edits', ok: value?.ok !== false, summary: text.slice(0, 9000) });
  } catch (error) {
    out({ write: 'apply_page_edits', ok: false, error: error.message });
  }
}
await client.close();
