// node del.mjs SERVER TOOL 'JSON'|@FILE   one tenant tool call, sent straight to the tenant
// node del.mjs rest /api/KIND/delete/ID    one platform delete call (REST_MODE)
import fs from "node:fs";
import path from "node:path";
const root = process.env.CLAUDE_PLUGIN_ROOT;
const { bridgeContext } = await import(path.join(root, "scripts/mcp-bridge.mjs"));
const { tenantFetch } = await import(path.join(root, "scripts/platform/tenant-fetch.mjs"));
const [server, tool, raw] = process.argv.slice(2);
const ctx = bridgeContext(process.cwd(), process.env.CLAUDE_CODE_SESSION_ID, null);
const origin = new URL(ctx.url).origin;
if (server === "rest") {
  if (!/^\/api\/[a-z-]+\/delete\/[A-Za-z0-9_]+$/.test(tool || "")) { console.log("rest takes /api/KIND/delete/ID only"); process.exit(2); }
  const res = await tenantFetch(ctx.tenant, tool, { method: "POST", headers: { "content-type": "application/json", origin } }, { cookie: ctx.cookie });
  console.log("HTTP " + res.status);
  console.log((await res.text()).slice(0, 2000));
  process.exit(0);
}
if (!server || !tool || !raw) { console.log("usage: node del.mjs SERVER TOOL JSON|@FILE"); process.exit(2); }
const args = JSON.parse(raw.startsWith("@") ? fs.readFileSync(raw.slice(1), "utf8") : raw);
const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: tool, arguments: args } });
const headers = { "content-type": "application/json", accept: "application/json, text/event-stream", origin, ...ctx.client };
const res = await tenantFetch(ctx.tenant, "/mcp/" + server, { method: "POST", headers, body }, { base: ctx.url, cookie: ctx.cookie });
const text = await res.text();
const data = text.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n") || text;
console.log("HTTP " + res.status);
console.log(data.slice(0, 4000));
