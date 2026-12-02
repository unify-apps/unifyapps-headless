#!/usr/bin/env node
// GitHub Copilot's own form of each hook in `hooks/hooks.json`.
//
// Copilot reads the same hooks file as Claude Code, but two things differ:
//
//   * It runs a hook's `command` through bash on macOS and Linux and through
//     PowerShell on Windows (pwsh when it is on PATH, else Windows PowerShell
//     5.1), unless the hook has its own `bash` or `powershell` field, which
//     wins on that system.
//   * A PreToolUse hook that exits non-zero denies the tool call. Claude Code
//     blocks only on exit 2. So a hook that cannot start Node (`node` not on
//     PATH, as on a machine whose only Node is the private one the installer
//     downloaded, or no Node at all) refuses every tool call in Copilot: the
//     session cannot even read a file.
//
// So each hook gets a `bash` and a `powershell` field, written from its
// `command`, that Copilot alone reads. Each finds Node the way the installer
// does (the private Node under UA_HOME first, then `node` on PATH), does
// nothing when there is no Node or no plugin folder, and exits 0 whatever the
// script exits with, as Claude Code treats it: a hook decides by what it
// prints, never by crashing. A hook only Gemini runs does nothing here.
//
//   node scripts/release/copilot-hooks.mjs           write them
//   node scripts/release/copilot-hooks.mjs --check   exit 1 when one is stale
//   node scripts/release/copilot-hooks.mjs --selftest run each form in every shell here
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOOK_IF_ROOT, HOOK_UNLESS_CLAUDE } from '../lib/node-launch.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
export const HOOKS_FILE = 'hooks/hooks.json';

const DIRECT = /^node "\$\{CLAUDE_PLUGIN_ROOT\}\/([^"]+)"(.*)$/u;
const IF_ROOT = `node -e "${HOOK_IF_ROOT}" "\${CLAUDE_PLUGIN_ROOT}" `;
const UNLESS_CLAUDE = `node -e "${HOOK_UNLESS_CLAUDE}" `;

/** The script (relative to the plugin folder) and the words after it, or null for a Gemini-only hook. */
export function hookTarget(command) {
  if (command.startsWith(UNLESS_CLAUDE)) return null;
  const direct = DIRECT.exec(command);
  if (direct) return { script: direct[1], rest: direct[2] };
  if (command.startsWith(IF_ROOT)) {
    const [script, ...words] = command.slice(IF_ROOT.length).split(' ');
    return { script, rest: words.length ? ` ${words.join(' ')}` : '' };
  }
  throw new Error(`copilot-hooks: a hook this does not know how to start: ${command.slice(0, 80)}`);
}

// Only plain `$NAME` and `$(…)` in the shell forms: Copilot fills in
// `${CLAUDE_PLUGIN_ROOT}` itself, so a `${…}` of the shell's own could be read
// as one of its variables.
const bashForm = ({ script, rest }) => [
  'r="${CLAUDE_PLUGIN_ROOT}"; [ -n "$r" ] || r=$CLAUDE_PLUGIN_ROOT; [ -n "$r" ] || exit 0',
  'h=$UA_HOME; [ -n "$h" ] || h=$HOME/.unifyapps-solutions',
  'n=$h/runtime/node/bin/node; [ -x "$n" ] || n=$(command -v node) || exit 0',
  `"$n" "$r/${script}"${rest}; exit 0`,
].join('; ');

const powershellForm = ({ script, rest }) => [
  '$r = "${CLAUDE_PLUGIN_ROOT}"; if (-not $r) { $r = $env:CLAUDE_PLUGIN_ROOT }; if (-not $r) { exit 0 }',
  '$h = $env:UA_HOME; if (-not $h) { $h = Join-Path $HOME \'.unifyapps-solutions\' }',
  // node.exe is the private Node on Windows; bin/node where pwsh runs elsewhere.
  '$n = "$h/runtime/node/node.exe"; if (-not (Test-Path $n)) { $n = "$h/runtime/node/bin/node" }; if (-not (Test-Path $n)) { $n = (Get-Command node -ErrorAction SilentlyContinue).Source }; if (-not $n) { exit 0 }',
  `$input | & $n "$r/${script}"${rest}; exit 0`,
].join('; ');

/** `{ bash, powershell }` for a hook whose Claude Code form is `command`. */
export function copilotHookForms(command) {
  const target = hookTarget(command);
  return target ? { bash: bashForm(target), powershell: powershellForm(target) } : { bash: 'exit 0', powershell: 'exit 0' };
}

/** hooks.json as it should be: each hook keeps its own fields, with Copilot's forms after `command`. */
export function hooksWithCopilotForms(root = ROOT) {
  const json = JSON.parse(fs.readFileSync(path.join(root, HOOKS_FILE), 'utf8'));
  for (const groups of Object.values(json.hooks)) {
    for (const group of groups) {
      group.hooks = group.hooks.map(({ type, command, bash, powershell, ...rest }) => ({ type, command, ...copilotHookForms(command), ...rest }));
    }
  }
  return `${JSON.stringify(json, null, 2)}\n`;
}

// Line endings aside: git on Windows may check the file out with CRLF.
export const copilotHooksAreCurrent = (root = ROOT) => fs.readFileSync(path.join(root, HOOKS_FILE), 'utf8').replace(/\r\n/gu, '\n') === hooksWithCopilotForms(root);

/** The full path of `name` on this process's PATH, or null. */
function onPath(name) {
  const endings = process.platform === 'win32' ? ['.exe', '.cmd', ''] : [''];
  for (const dir of String(process.env.PATH ?? '').split(path.delimiter).filter(Boolean)) {
    for (const ending of endings) {
      const file = path.join(dir, `${name}${ending}`);
      try { if (fs.statSync(file).isFile()) return file; } catch { /* not here */ }
    }
  }
  return null;
}

/**
 * Runs each Copilot form for real, the way Copilot does (the command filled in,
 * the payload on stdin, a PATH with no Node), in every shell this machine has:
 * bash, PowerShell 7 (pwsh) and Windows PowerShell 5.1. Returns the shells it
 * ran and the problems it found.
 */
export function selfTest(root = ROOT) {
  const problems = [], shells = [];
  const probe = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ua-copilot-hook-')));
  const plugin = path.join(probe, 'plugin');
  fs.mkdirSync(path.join(plugin, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(plugin, 'scripts', 'probe.mjs'), "let t='';for await (const c of process.stdin) t+=c;process.stdout.write(`ran:${process.argv.slice(2).join(',')}:${t.trim()}`);\n");
  fs.writeFileSync(path.join(plugin, 'scripts', 'crash.mjs'), 'throw new Error("boom");\n');
  const withNode = path.join(probe, 'ua'), noNode = path.join(probe, 'empty');
  const nodeFile = path.join(withNode, 'runtime', 'node', process.platform === 'win32' ? 'node.exe' : path.join('bin', 'node'));
  fs.mkdirSync(path.dirname(nodeFile), { recursive: true });
  // A link, not a copy, outside Windows: a Node that loads a library from beside
  // itself (Homebrew's loads @rpath/libnode.dylib) cannot run as a lone copy.
  if (process.platform === 'win32') fs.copyFileSync(process.execPath, nodeFile);
  else fs.symlinkSync(fs.realpathSync(process.execPath), nodeFile);
  fs.mkdirSync(noNode);
  // The private Node on its own, before any shell: if this fails, every case that needs it fails too.
  const direct = spawnSync(nodeFile, ['-e', 'process.stdout.write(String(require("fs").readFileSync(0)))'], { input: 'direct-ok', encoding: 'utf8', timeout: 60_000 });
  if (direct.stdout !== 'direct-ok') problems.push(`the private Node does not run by itself: ${direct.error?.code ?? `exit ${direct.status}`}, printed "${direct.stdout}" ${String(direct.stderr ?? '').trim().slice(0, 400)}`);
  // A PATH with the system's own folders and no Node.
  const bare = process.platform === 'win32'
    ? [path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32'), path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0')].join(';')
    : '/usr/bin:/bin';

  // The machine's own environment with Node taken off PATH, as Copilot gives a
  // hook. A bare environment is no test: on Windows, Node started from
  // PowerShell with only a handful of variables prints nothing and never exits.
  // Every spelling of PATH (Windows' is often `Path`) is dropped first, so the
  // child gets exactly one.
  const hookEnv = (set) => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(path|ua_home|claude_plugin_root|npm_config_script_shell)$/iu.test(key)));
    return { ...env, ...set };
  };
  const runners = [];
  const bash = process.platform === 'win32' ? null : '/bin/bash';
  if (bash && fs.existsSync(bash)) runners.push(['bash', (form) => [bash, ['-c', form.bash]]]);
  for (const [label, exe, flags] of [['pwsh', onPath('pwsh'), ['-NoProfile', '-NoLogo', '-Command']], ['Windows PowerShell 5.1', process.platform === 'win32' ? onPath('powershell') : null, ['-NoProfile', '-NoLogo', '-Command']]]) {
    if (exe) runners.push([label, (form) => [exe, [...flags, form.powershell]]]);
  }
  const deny = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'ls ua-delete-yes' }, cwd: probe, session_id: 'x' });
  const cases = [
    ['finds the private Node off PATH and passes the payload on', 'node "${CLAUDE_PLUGIN_ROOT}/scripts/probe.mjs" a', withNode, '{"tool":"x"}', (out) => out === 'ran:a:{"tool":"x"}'],
    ['does nothing when there is no Node', 'node "${CLAUDE_PLUGIN_ROOT}/scripts/probe.mjs"', noNode, '{}', (out) => out === ''],
    ['exits 0 when the script crashes', 'node "${CLAUDE_PLUGIN_ROOT}/scripts/crash.mjs"', withNode, '{}', (out) => out === ''],
    ['runs the real guard, which refuses a call naming the delete-yes folder', 'node "${CLAUDE_PLUGIN_ROOT}/scripts/tool-guard.mjs"', withNode, deny, (out) => /"permissionDecision":"deny"/u.test(out)],
  ];
  for (const [label, run] of runners) {
    shells.push(label);
    for (const [name, command, uaHome, input, ok] of cases) {
      const form = copilotHookForms(command);
      const filled = { bash: form.bash.replaceAll('${CLAUDE_PLUGIN_ROOT}', plugin), powershell: form.powershell.replaceAll('${CLAUDE_PLUGIN_ROOT}', plugin) };
      const [exe, args] = run(filled);
      // The real guard runs from this copy's own folder, by its real path.
      const pluginRoot = name.startsWith('runs the real guard') ? fs.realpathSync(root) : plugin;
      const result = spawnSync(exe, args.map((arg) => arg.replaceAll(plugin, pluginRoot)), {
        input, encoding: 'utf8', timeout: 60_000,
        env: hookEnv({ PATH: bare, HOME: probe, USERPROFILE: probe, UA_HOME: uaHome }),
      });
      const out = String(result.stdout ?? '').trim();
      if ((result.status !== 0 || !ok(out)) && name.startsWith('runs the real guard')) {
        fs.writeFileSync(path.join(plugin, 'scripts', 'diag-w.mjs'), "import fs from 'node:fs'; let t='';for await (const c of process.stdin) t+=c; fs.writeSync(1, 'W:' + JSON.stringify(t));\n");
        for (const variant of ['diag-w.mjs']) {
          const f = copilotHookForms(`node "\${CLAUDE_PLUGIN_ROOT}/scripts/${variant}"`);
          const [e2, a2] = run({ bash: f.bash.replaceAll('${CLAUDE_PLUGIN_ROOT}', plugin), powershell: f.powershell.replaceAll('${CLAUDE_PLUGIN_ROOT}', plugin) });
          const v = spawnSync(e2, a2, { input, encoding: 'utf8', timeout: 20_000, env: hookEnv({ PATH: bare, HOME: probe, USERPROFILE: probe, UA_HOME: uaHome }) });
          problems.push(`  diag ${label} ${variant}: ${v.error?.code ?? `exit ${v.status}`}, out ${JSON.stringify(String(v.stdout ?? '').slice(0, 400))} err ${JSON.stringify(String(v.stderr ?? '').slice(0, 300))}`);
        }
        const g = spawnSync(exe, args.map((arg) => arg.replaceAll(plugin, pluginRoot)), { input, encoding: 'utf8', timeout: 20_000, env: hookEnv({ PATH: bare, HOME: probe, USERPROFILE: probe, UA_HOME: uaHome, NODE_DEBUG: '' }) });
        problems.push(`  diag ${label} guard again: ${g.error?.code ?? `exit ${g.status}`}, out ${JSON.stringify(String(g.stdout ?? '').slice(0, 300))} err ${JSON.stringify(String(g.stderr ?? '').slice(0, 300))} cmd ${JSON.stringify(args.at(-1).slice(-160))}`);
      }
      if (result.status !== 0 || !ok(out)) problems.push(`${label}: ${name}: ${result.error?.code === 'ETIMEDOUT' ? 'timed out after 60s' : `exit ${result.status}`}, printed "${out.slice(0, 160)}" ${String(result.stderr ?? '').trim().replace(/\s+/gu, ' ').slice(0, 600)}`);
    }
  }
  // Best effort: on Windows a Node a timed-out hook left running still holds
  // node.exe open, and the results matter more than the temporary folder.
  try { fs.rmSync(probe, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (error) {
    process.stderr.write(`copilot-hooks: left ${probe} behind (${error.code ?? error.message})\n`);
  }
  return { shells, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    if (!copilotHooksAreCurrent()) { console.error(`${HOOKS_FILE} is out of date: run node scripts/release/copilot-hooks.mjs`); process.exit(1); }
  } else if (process.argv.includes('--selftest')) {
    const { shells, problems } = selfTest();
    console.log(`ran in: ${shells.join(', ') || 'no shell'}`);
    for (const problem of problems) console.error(`FAIL ${problem}`);
    if (!shells.length || problems.length) process.exit(1);
    console.log('ok');
  } else fs.writeFileSync(path.join(ROOT, HOOKS_FILE), hooksWithCopilotForms());
}
