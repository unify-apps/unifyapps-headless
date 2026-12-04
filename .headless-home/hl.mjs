const { bridgeContext, createBridge } = await import(process.env.R + '/scripts/mcp-bridge.mjs');
const fs = await import('node:fs');
const [server, tool, raw = '{}'] = process.argv.slice(2);
const send = createBridge('/mcp/' + server, { context: () => bridgeContext(process.cwd(), process.env.CLAUDE_CODE_SESSION_ID, null) });
const ask = async (method, params) => { const r = (await send({ jsonrpc: '2.0', id: 1, method, params })).find((x) => x && x.id === 1); if (!r || r.error) throw new Error(r && r.error ? r.error.message : 'no answer'); return r.result; };
const { addTokens, replyTokens } = await import(process.env.R + '/scripts/lib/knowledge-tokens.mjs');
const tokenFile = (args) => (server === 'application-builder' && /^[a-z0-9-]{1,80}$/.test(args.agent || '') && ['get_app_builder_knowledge', 'apply_page_edits', 'update_event_actions'].includes(tool) ? import.meta.dirname + '/tokens-' + args.agent + '.json' : null);
const kept = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {});
if (tool === '--list') { const want = raw === '{}' ? '' : raw; for (const t of (await ask('tools/list', {})).tools.filter((t) => t.name.includes(want))) console.log(t.name, JSON.stringify({ required: (t.inputSchema && t.inputSchema.required) || [], args: Object.keys((t.inputSchema && t.inputSchema.properties) || {}) })); }
else if (tool === '--schema') { const found = (await ask('tools/list', {})).tools.find((t) => t.name === raw); console.log(found ? JSON.stringify(found.inputSchema, null, 1) : 'no tool ' + raw + ' on ' + server + '; run --list to see names'); }
else { const args = JSON.parse(raw.startsWith('@') ? fs.readFileSync(raw.slice(1), 'utf8') : raw); const file = tokenFile(args); const key = tool === 'get_app_builder_knowledge' ? 'have' : 'knowledgeTokens'; const fresh = key === 'have' && Array.isArray(args.have) && !args.have.length; const list = file && !fresh ? kept(file) : {}; if (Object.keys(list).length) args[key] = [...new Set([...(args[key] || []), ...Object.values(list)])]; const res = await ask('tools/call', { name: tool, arguments: args }); if (file) fs.writeFileSync(file, JSON.stringify(addTokens(list, replyTokens(res)))); console.log((res.content || []).map((c) => (c && c.text) || '').join('')); if (res.isError) process.exit(1); }
process.exit(0);
