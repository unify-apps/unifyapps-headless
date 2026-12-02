// How a host starts a plugin script with Node alone, no shell.
//
// Most hosts fill in the plugin's folder themselves (`${CLAUDE_PLUGIN_ROOT}`,
// `${PLUGIN_ROOT}`, `${extensionPath}`), so their manifests run
// `node <folder>/scripts/<file>.mjs`. Two cannot: Codex fills in nothing, and
// `.mcp.json` must work for Copilot's `PLUGIN_ROOT`, Claude Code's
// `CLAUDE_PLUGIN_ROOT` and a checkout opened as a project. Those run a few lines
// of Node with `node -e` that work out the folder, then run the script as if
// Node had been given its real path: `process.argv[1]` is the script with any
// symlink resolved, so its own "am I the entry point" check passes even when
// the plugin folder is reached through a link.
//
// The code holds no `$`, no backtick and no double quote, so no host fills
// anything into it and no shell or JSON quoting changes it.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const UA_HOME = path.resolve(process.env.UA_HOME || path.join(os.homedir(), '.unifyapps-solutions'));

/** The folder UnifyApps Headless keeps its private runtimes in (`runtime.sh`'s UA_RUNTIME_HOME). */
export const RUNTIME_HOME = path.join(UA_HOME, 'runtime');

/** Where the private Node's `node` lives: `bin/` on macOS and Linux, the folder itself on Windows. */
export const privateNodeDir = (platform = process.platform, runtimeHome = RUNTIME_HOME) => (platform === 'win32'
  ? path.join(runtimeHome, 'node') : path.join(runtimeHome, 'node', 'bin'));

/** PATH with the private Node, the private Claude Code and ~/.local/bin first, each once. */
export function runtimePath(current = process.env.PATH ?? '', platform = process.platform, runtimeHome = RUNTIME_HOME) {
  const first = [
    privateNodeDir(platform, runtimeHome),
    path.join(runtimeHome, 'claude', 'node_modules', '.bin'),
    path.join(os.homedir(), '.local', 'bin'),
  ];
  const rest = String(current).split(path.delimiter).filter(Boolean);
  return [...new Set([...first, ...rest])].join(path.delimiter);
}

/**
 * What a file written on this machine should start Node with: the full path of
 * UnifyApps Headless's private Node when that is the one running (it is on no
 * PATH, so a host would not find a bare `node`), else `node`, so a person who
 * updates their own Node is not left pointing at a version they removed.
 */
export function nodeCommand(execPath = process.execPath, runtimeHome = RUNTIME_HOME) {
  const relative = path.relative(runtimeHome, execPath);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative) ? execPath : 'node';
}

/**
 * The `node -e` code that runs the script named by its first argument, a path
 * relative to the plugin folder, from the folder `rootCode` evaluates to.
 * `env` sets variables first, for the script and everything it starts: a string
 * as it is, `{ raw }` as code (`{ raw: 'r' }` is the plugin folder).
 */
export function loaderCode(rootCode, env = {}) {
  const value = (v) => (typeof v === 'object' ? v.raw : JSON.stringify(String(v)).replaceAll('"', "'"));
  const sets = Object.entries(env).map(([key, v]) => `process.env.${key}=${value(v)};`).join('');
  const code = `const p=require('path');const r=${rootCode};${sets}const f=require('fs').realpathSync(p.join(r,process.argv[1]));`
    + `process.argv.splice(1,1,f);import(require('url').pathToFileURL(f).href)`;
  if (/[$`"]/u.test(code)) throw new Error(`loaderCode: the code must not hold $, \` or ": ${code}`);
  return code;
}

/** `node` arguments that run `script` (relative to the plugin folder) through `loaderCode`. */
export const loaderArgs = (code, script, ...rest) => ['-e', code, script, ...rest];

/** The plugin folder from the variable the host sets, else the folder the host started in. */
export const ROOT_FROM_ENV = 'process.env.PLUGIN_ROOT||process.env.CLAUDE_PLUGIN_ROOT||process.cwd()';

// Hooks that must run in one host only. `hooks/hooks.json` is read by Claude
// Code and by Gemini CLI, and each fills in only its own folder variable, so a
// hook passes both as arguments and the code runs the script only when the
// right one is set: what `[ -n "${CLAUDE_PLUGIN_ROOT}" ] || exit 0` did in a shell.
const RUN = "const f=require('fs').realpathSync(p.join(r,s));process.argv=[process.argv[0],f,...a];import(require('url').pathToFileURL(f).href)";

/** `node -e HOOK_IF_ROOT "<root>" <script> [args…]`: runs the script only when root is set. */
export const HOOK_IF_ROOT = `const p=require('path'),[r,s,...a]=process.argv.slice(1);if(r){${RUN}}`;

/** `node -e HOOK_UNLESS_CLAUDE "${CLAUDE_PLUGIN_ROOT}" "<root>" <script> [args…]`: runs it only outside Claude Code. */
export const HOOK_UNLESS_CLAUDE = `const p=require('path'),[c,r,s,...a]=process.argv.slice(1);if(!c&&r){${RUN}}`;

/** `nodeCommand()` as the first word of a command line, quoted when it is a path. */
export const nodeInvocation = (command = nodeCommand()) => (command === 'node' ? 'node' : `"${command}"`);

/** The files in a plugin copy that start Node, by the plugin's own manifests. */
export const LAUNCH_FILES = Object.freeze([
  '.claude-plugin/plugin.json', '.codex-plugin/plugin.json', '.github/plugin/plugin.json', '.mcp.json',
  'mcp_config.json', 'gemini-extension.json', 'hooks/hooks.json',
]);

/**
 * Points every server and hook in the plugin copy at `dir` to `command` instead
 * of a bare `node`: used by the installer when the private Node is the one
 * running, which no PATH names. Returns the files it changed. A copy started
 * with a bare `node` is left as it is.
 */
export function pinNode(dir, command = nodeCommand()) {
  if (command === 'node') return [];
  const changed = [];
  const visit = (value) => {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!value || typeof value !== 'object') return;
    if (value.command === 'node') value.command = command;
    else if (typeof value.command === 'string' && value.type === 'command' && value.command.startsWith('node ')) {
      value.command = `${nodeInvocation(command)}${value.command.slice('node'.length)}`;
    }
    Object.values(value).forEach(visit);
  };
  for (const file of LAUNCH_FILES) {
    const full = path.join(dir, file);
    if (!fs.existsSync(full)) continue;
    const before = fs.readFileSync(full, 'utf8');
    const json = JSON.parse(before);
    visit(json);
    const after = `${JSON.stringify(json, null, 2)}\n`;
    if (after !== before) { fs.writeFileSync(full, after); changed.push(file); }
  }
  return changed;
}

/**
 * `env` with npm told which shell runs a package's command (`npx <package>`).
 * npm uses /bin/sh by default, and on macOS /bin/sh starts bash, so `npx` would
 * need bash there; zsh, which every Mac has, does the same job. A shell the
 * person set (npm_config_script_shell) is kept, and other systems are left as
 * they are (Linux's /bin/sh is usually dash, Windows uses cmd.exe).
 */
export function npmShellEnv(env = process.env, platform = process.platform, exists = fs.existsSync) {
  if (platform !== 'darwin' || env.npm_config_script_shell || env.NPM_CONFIG_SCRIPT_SHELL || !exists('/bin/zsh')) return env;
  return { ...env, npm_config_script_shell: '/bin/zsh' };
}
