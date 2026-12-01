// node del.mjs SERVER TOOL 'JSON'|@FILE   one tenant tool call, sent straight to the tenant
import fs from "node:fs";
import path from "node:path";
const root = process.env.CLAUDE_PLUGIN_ROOT;
const { bridgeContext } = await import(path.join(root, "scripts/mcp-bridge.mjs"));
const { tenantFetch } = await import(path.join(root, "scripts/platform/tenant-fetch.mjs"));
const [server, tool, raw] = process.argv.slice(2);
if (!server || !tool || !raw) { console.log("usage: node del.mjs SERVER TOOL JSON|@FILE"); process.exit(2); }
const args = JSON.parse(raw.startsWith("@") ? fs.readFileSync(raw.slice(1), "utf8") : raw);
const ctx = bridgeContext(process.cwd(), process.env.CLAUDE_CODE_SESSION_ID, null);
const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } });
const headers = { "content-type": "application/json", accept: "application/json, text/event-stream", origin: new URL(ctx.url).origin, ...ctx.client };
const res = await tenantFetch(ctx.tenant, "/mcp/" + server, { method: "POST", headers, body }, { base: ctx.url, cookie: ctx.cookie });
const text = await res.text();
const data = text.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n") || text;
console.log("HTTP " + res.status);
console.log(data.slice(0, 4000));
