const { bridgeContext, createBridge } = await import(process.env.R + '/scripts/mcp-bridge.mjs');
const fs = await import('node:fs');
const [server, tool, raw = '{}'] = process.argv.slice(2);
const send = createBridge('/mcp/' + server, { context: () => bridgeContext(process.cwd(), process.env.CLAUDE_CODE_SESSION_ID, null) });
const ask = async (method, params) => { const r = (await send({ jsonrpc: '2.0', id: 1, method, params })).find((x) => x && x.id === 1); if (!r || r.error) throw new Error(r && r.error ? r.error.message : 'no answer'); return r.result; };
if (tool === '--describe') {
  const want = raw === '{}' ? '' : raw;
  const j = await ask('tools/list', {});
  for (const t of j.tools) {
    if (want && !t.name.includes(want)) continue;
    console.log('##### ' + t.name + '\n' + (t.description || '') + '\nSCHEMA ' + JSON.stringify(t.inputSchema || {}));
  }
} else if (tool === '--list') {
  const want = raw === '{}' ? '' : raw;
  for (const t of (await ask('tools/list', {})).tools.filter((t) => t.name.includes(want))) console.log(t.name, JSON.stringify({ required: (t.inputSchema && t.inputSchema.required) || [], args: Object.keys((t.inputSchema && t.inputSchema.properties) || {}) }));
} else {
  const args = JSON.parse(raw.startsWith('@') ? fs.readFileSync(raw.slice(1), 'utf8') : raw);
  const res = await ask('tools/call', { name: tool, arguments: args });
  console.log((res.content || []).map((c) => (c && c.text) || '').join(''));
  if (res.isError) process.exit(1);
}
process.exit(0);
