const mod = process.env.R + '/scripts/mcp-bridge.mjs';
const { bridgeContext, createBridge } = await import(mod);
const server = process.argv[2] || 'application-builder';
const want = process.argv[3] || 'apply_page_edits';
const send = createBridge('/mcp/' + server, { context: () => bridgeContext(process.cwd(), process.env.CLAUDE_CODE_SESSION_ID, null) });
const r = (await send({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })).find((x) => x && x.id === 1);
const t = (r.result.tools || []).find((x) => x.name === want);
console.log(t ? JSON.stringify(t.inputSchema, null, 1) + '\n----\n' + t.description : 'NOT FOUND: ' + (r.result.tools || []).map((x) => x.name).join(','));
