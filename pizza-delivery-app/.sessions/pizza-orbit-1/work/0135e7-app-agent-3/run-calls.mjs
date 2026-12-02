// Runs a list of tool calls on one MCP server, IN ORDER, through ONE bridge
// instance, so a write that the tenant ties to an earlier read shares the same
// knowledge-token list. The call list is a JSON file of
// { tool, args } or { tool, argsFile: "<path to the args json>" }.
import fs from 'node:fs';
import path from 'node:path';

const [server, callsFile] = process.argv.slice(2);
const tools = await import(process.env.R + '/scripts/tool-calls.mjs');
const calls = JSON.parse(fs.readFileSync(callsFile, 'utf8'));
const client = tools.openTools(server, {
  cwd: process.cwd(),
  sessionId: process.env.CLAUDE_CODE_SESSION_ID,
});
try {
  for (let i = 0; i < calls.length; i += 1) {
    const entry = calls[i];
    const args = entry.argsFile
      ? { ...(entry.args ?? {}), argsFile: path.resolve(entry.argsFile) }
      : (entry.args ?? {});
    try {
      const value = await client.call(entry.tool, args);
      console.log(JSON.stringify({ index: i, tool: entry.tool, ok: true, value }));
    } catch (error) {
      console.log(JSON.stringify({ index: i, tool: entry.tool, ok: false, error: error.message }));
    }
  }
} finally {
  await client.close();
}
