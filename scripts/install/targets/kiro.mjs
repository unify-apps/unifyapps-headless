// Kiro: no plugin of its own carries skills, MCP servers, builders and hooks
// together, so each is written into Kiro's home, `~/.kiro`, where `kiro-cli`
// reads it at every start (folder/kiro-files.mjs). Kiro IDE reads the same
// home, less the hooks.
import path from 'node:path';
import { removeKiroFiles, writeKiroFiles } from '../../folder/kiro-files.mjs';
import { home, versionOf, which } from '../util.mjs';

const kiro = () => which('kiro-cli', [path.join(home(), '.local', 'bin')]);

export default {
  id: 'kiro',
  label: 'Kiro',

  detect() {
    const bin = kiro();
    if (!bin) return { found: false, note: 'not found' };
    const version = versionOf(bin);
    return version ? { found: true, version } : { found: false, note: 'found but it cannot run' };
  },

  install({ pluginRoot }) {
    const { skills, agents, servers } = writeKiroFiles(pluginRoot);
    const notes = [`Added ${skills} skills, ${agents} builders and ${servers} MCP servers to ~/.kiro, each named ua-….`];
    // Global hooks are read by the V3 engine, which interactive chat uses by default.
    const major = Number(/(\d+)\./u.exec(versionOf(kiro()) ?? '')?.[1]);
    if (major < 3) notes.push('This Kiro CLI is older than 3.0 and does not read ~/.kiro/hooks: update it (`kiro-cli update`), or the builders run without the UnifyApps Headless guard.');
    notes.push('Kiro IDE reads the same skills, builders and servers, but not these hooks: there the builders run without the UnifyApps Headless guard.');
    return { start: 'Start a new Kiro session (`kiro-cli`) and type /ua-setup.', notes };
  },

  uninstall() {
    removeKiroFiles();
  },
};
