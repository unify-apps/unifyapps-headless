// Whether GitHub Copilot lets MCP servers run here: its own logs, and the GitHub
// address it reads the company's policy from.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const HOME = path.resolve(process.env.COPILOT_HOME || path.join(os.homedir(), '.copilot'));
const POLICY = /blocked by policy|disabled by your organization|Failed to fetch MCP registry policy|not allowed by (?:your )?(?:organization|enterprise|policy)/iu;
const START_ERROR = /mcp.*(?:ENOENT|EACCES|EPERM|spawn|timed? ?out|failed to (?:start|connect))/iu;
const ADMIN = 'In the GitHub organization or enterprise that pays for this Copilot seat, under Copilot policies: turn on "MCP servers in Copilot", and where access is "Registry only", choose "Allow all" or add the UnifyApps Headless servers. Then quit the app fully and open it again.';

/** The last matching line of the newest logs. Only the end of each file is read. */
function inLogs(pattern) {
  const folder = path.join(HOME, 'logs');
  let files = [];
  try { files = fs.readdirSync(folder).filter((name) => name.endsWith('.log')).map((name) => { const file = path.join(folder, name), { mtimeMs: at, size } = fs.statSync(file); return { file, at, size }; }); } catch { return null; }
  // Two days: an older line may be a problem somebody has since fixed.
  for (const { file, size } of files.filter(({ at }) => Date.now() - at < 48 * 3600_000).sort((a, b) => b.at - a.at).slice(0, 6)) {
    const want = Math.min(size, 2_000_000), buffer = Buffer.alloc(want), handle = fs.openSync(file, 'r');
    try { fs.readSync(handle, buffer, 0, want, size - want); } finally { fs.closeSync(handle); }
    const line = buffer.toString('utf8').split('\n').filter((text) => pattern.test(text)).pop();
    if (line) return line.trim().slice(0, 400);
  }
  return null;
}

export async function copilotStep({ works, skip, fails, trustSystemCertificates }) {
  if (!fs.existsSync(HOME)) return skip('GitHub Copilot is not on this computer.');
  const blocked = inLogs(POLICY);
  if (blocked) return fails('COPILOT_POLICY', `Copilot's log says: ${blocked}`, 'IT', /fetch/iu.test(blocked) ? 'Let the Copilot app reach https://api.github.com. Copilot blocks every MCP server when it cannot read the company policy there.' : ADMIN);
  try {
    trustSystemCertificates();
    await fetch('https://api.github.com/zen', { headers: { 'user-agent': 'check-plugin' }, signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    // Copilot itself trusts this computer's certificates; only our Node does not, and the network step says so.
    if (/CERT|SELF_SIGNED|SIGNATURE/u.test(error?.cause?.code ?? '')) return skip('Node does not trust the certificate this network gives, so GitHub could not be asked.');
    return fails('GITHUB_BLOCKED', `Node cannot reach https://api.github.com (${error?.cause?.code ?? error.name}). Copilot reads the company's MCP policy there, and blocks every MCP server when it cannot.`, 'IT', 'Allow https://api.github.com.');
  }
  const error = inLogs(START_ERROR);
  if (error) return fails('COPILOT_LOG', `Copilot's log says: ${error}`, 'you', 'Fix the first other step that fails in this report. If none does, send UnifyApps this report.');
  const managed = process.platform === 'win32' && fs.existsSync(path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'GitHubCopilot', 'managed-settings.json'));
  // GitHub's own servers can hold the policy too, so this never proves there is none.
  return works(`No block is written in Copilot's logs of the last 2 days.${managed ? ' This computer has company settings for Copilot (managed-settings.json).' : ''} A company policy kept on GitHub cannot be seen from here.`);
}
