import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';

const AGENT = 'd9ee58-app-agent-1';
const HOST = 'ai-factory.engineering.unifyapps.com';
const APP = 'zz-af-team-desk';
const PAGE = 'e_6b0dac536169ec117451ddcf';
const DS = 'e_6b0dac926e722b213011eea3';
const TABLE = 'b_nHjWq';

const tools = openTools('application-builder');

const read = await tools.call('get_app_builder_knowledge', {
  agent: AGENT, have: [],
  nodes: ['blocks/table', 'blocks/table/pagination', 'concepts/pages/page-settings'],
});
console.log('READ', JSON.stringify({ ok: read.ok, tokens: read.tokens, omitted: read.omitted }).slice(0, 600));

const steps = [
  {
    tool: 'update_data_sources',
    args: {
      edits: [{
        id: DS,
        pageIds: [PAGE],
        set: {
          properties: [
            { op: 'set', path: 'inputs.page.limit', value: `{{ ${TABLE}['content']['page']['size'] }}` },
            { op: 'set', path: 'inputs.page.offset', value: `{{ ${TABLE}['content']['page']['offset'] }}` },
            { op: 'set', path: 'advancedOptions.timing.runQueryOnPageLoad', value: false },
          ],
        },
      }],
    },
  },
  {
    tool: 'update_blocks',
    args: {
      edits: [{
        blockId: TABLE,
        ops: [{
          op: 'set',
          path: 'content.addOns.page',
          value: { type: 'PAGE', size: 50, total: `{{ ${DS}['data']['total'] }}` },
        }],
      }],
    },
  },
  {
    tool: 'update_page_settings',
    args: { documentTitle: 'Tickets' },
  },
];

const write = await tools.call('apply_page_edits', { host: HOST, interfaceId: APP, agent: AGENT, pageId: PAGE, steps });
console.log('WRITE', JSON.stringify(write).slice(0, 3000));
await tools.close();
