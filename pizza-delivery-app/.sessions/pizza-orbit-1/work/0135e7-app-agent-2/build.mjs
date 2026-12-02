import fs from 'node:fs';
import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';

const S = '/sandbox/workspace/pizza-delivery-app';
const W = S + '/.sessions/pizza-orbit-1/work/0135e7-app-agent-2';
const H = 'https://orbit.uat.unifyapps.com';
const APP = 'orbit-pizza-delivery';
const AGENT = '0135e7-app-agent-2';
const PAGE = 'e_6b0fdb04dfeb7c2b38ec3af1';

const tools = openTools('application-builder', { cwd: S, sessionId: 'pizza-orbit-1' });
const show = (label, value) => console.log('### ' + label + '\n' + (typeof value === 'string' ? value : JSON.stringify(value)));

try {
  const k = await tools.call('get_app_builder_knowledge', {
    nodes: [
      'ai-editing/batch-edits', 'ai-editing/creating-blocks', 'ai-editing/condition-objects', 'concepts/blocks',
      'blocks/stack', 'blocks/typography', 'blocks/button', 'blocks/repeatable', 'blocks/card', 'blocks/icon',
      'blocks/tag', 'blocks/loader', 'blocks/text-input', 'blocks/single-select',
      'concepts/appearance-styles', 'concepts/data-binding', 'concepts/pages/page-variables',
    ],
    agent: AGENT,
    have: [],
  });
  show('knowledge tokens', k.tokens || k);
  fs.writeFileSync(W + '/knowledge-tokens.json', JSON.stringify(k.tokens || []));

  const layout = await tools.call('apply_page_edits', {
    host: H, interfaceId: APP, agent: AGENT, argsFile: W + '/menu-layout.json',
  });
  show('layout', layout);

  const variable = await tools.call('apply_page_edits', {
    host: H, interfaceId: APP, agent: AGENT, argsFile: W + '/app-variable.json',
  });
  show('app variable', variable);
} catch (error) {
  show('ERROR', error.message);
  process.exitCode = 1;
} finally {
  await tools.close();
}
