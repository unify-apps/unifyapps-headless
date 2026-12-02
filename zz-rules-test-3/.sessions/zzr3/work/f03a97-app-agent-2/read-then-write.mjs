// One process, one bridge: read the sheets this page needs, then write, so the
// builder's token list is alive for the write.
import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';

const host = 'ai-factory.engineering.unifyapps.com';
const interfaceId = 'zz-rules-test-3';
const agent = 'f03a97-app-agent-2';
const argsFile = '/sandbox/workspace/zz-rules-test-3/.sessions/zzr3/work/f03a97-app-agent-2/edits-1.json';

const tools = openTools('application-builder', { cwd: '/sandbox/workspace/zz-rules-test-3' });

const knowledge = await tools.call('get_app_builder_knowledge', {
  nodes: ['ai-editing/batch-edits', 'ai-editing/creating-blocks', 'concepts/blocks',
    'blocks/stack', 'blocks/typography', 'concepts/appearance-styles'],
  agent, host, interfaceId,
});
console.log('KNOWLEDGE ok=' + JSON.stringify({ ok: knowledge.ok, tokens: knowledge.tokens, omitted: knowledge.omitted, notFound: knowledge.notFound }));

const write = await tools.call('apply_page_edits', { host, interfaceId, agent, argsFile });
console.log('WRITE ' + JSON.stringify(write).slice(0, 3000));
await tools.close();
