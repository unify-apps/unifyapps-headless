import fs from 'node:fs';
import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';

const [, , server, callsFile, outFile] = process.argv;
const calls = JSON.parse(fs.readFileSync(callsFile, 'utf8'));
const tools = openTools(server);
const out = [];
try {
  for (const entry of calls) {
    try {
      const value = await tools.call(entry.tool, entry.args ?? {});
      out.push({ tool: entry.tool, ok: true, value });
    } catch (error) {
      out.push({ tool: entry.tool, ok: false, error: error.message });
    }
  }
} finally { await tools.close(); }
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log('DONE', out.map((r) => r.tool + ':' + r.ok).join(' '));
