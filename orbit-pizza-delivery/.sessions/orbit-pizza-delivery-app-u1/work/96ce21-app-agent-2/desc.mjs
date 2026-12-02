const { bridgeContext, createBridge } = await import(process.env.R + '/scripts/mcp-bridge.mjs');
const [server, want] = process.argv.slice(2);
const send = createBridge('/mcp/' + server, { context: () => bridgeContext(process.cwd(), process.env.CLAUDE_CODE_SESSION_ID, null) });
const r = (await send({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })).find((x) => x && x.id === 1);
const t = r.result.tools.find((x) => x.name === want);
console.log(t ? t.description : 'not found: ' + r.result.tools.map((x) => x.name).join(','));
process.exit(0);
