import { openTools } from '/sandbox/workspace/scripts/tool-calls.mjs';

const AGENT = 'd9ee58-app-agent-1';
const HOST = 'ai-factory.engineering.unifyapps.com';
const APP = 'zz-af-team-desk';
const PAGE = 'e_6b0dac536169ec117451ddcf';
const DS = 'e_6b0dac926e722b213011eea3';

const tools = openTools('application-builder');

// 1. Read every sheet the write leans on, in this same process, so the bridge
//    keeps their tokens and adds them to the write below.
const read = await tools.call('get_app_builder_knowledge', {
  agent: AGENT,
  have: [],
  nodes: ['concepts/blocks', 'blocks/stack', 'blocks/typography', 'blocks/loader',
    'blocks/table', 'blocks/table/empty-state', 'blocks/table/columns/text',
    'blocks/table/columns/tag', 'blocks/table/columns/common',
    'ai-editing/condition-objects', 'concepts/icon-names'],
});
console.log('READ', JSON.stringify({ ok: read.ok, tokens: read.tokens, omitted: read.omitted }));

const steps = [
  {
    tool: 'create_block',
    args: {
      componentType: 'Stack',
      tempId: 't_stack',
      name: 'Tickets body',
      placement: { parentBlockId: 'root_id' },
      props: [
        { path: 'appearance.direction', value: 'column' },
        { path: 'appearance.styles.width', value: 'w-full' },
        { path: 'appearance.styles.gap', value: { all: 'gap-3xl' } },
      ],
    },
  },
  {
    tool: 'create_block',
    args: {
      componentType: 'Typography',
      tempId: 't_title',
      name: 'Tickets heading',
      placement: { parentBlockId: 't_stack' },
      props: [
        { path: 'content.type', value: 'PLAIN_TEXT' },
        { path: 'content.value', value: 'Tickets' },
        { path: 'appearance.variant', value: 'text-xl' },
        { path: 'appearance.weight', value: 'semi-bold' },
        { path: 'appearance.color', value: 'text-primary' },
      ],
    },
  },
  {
    tool: 'create_block',
    args: {
      componentType: 'Loader',
      tempId: 't_loader',
      name: 'Tickets loading',
      placement: { parentBlockId: 't_stack' },
      props: [
        { path: 'appearance.type', value: 'CONTENT' },
        { path: 'appearance.styles.width', value: 'w-full' },
        { path: 'appearance.styles.height', value: { custom: '68px' } },
        { path: 'appearance.styles.minHeight', value: { custom: '12px' } },
        { path: 'appearance.styles.backgroundColor', value: { custom: '#E9E9E9FF' } },
        {
          path: 'visibility',
          value: {
            value: 'conditions',
            conditions: {
              type: 'filter',
              payload: {
                operator: 'AND',
                filters: [
                  { property: `{{ ${DS}['data'] }}`, filter: { operator: 'MISSING' } },
                  { property: `{{ ${DS}['error'] }}`, filter: { operator: 'MISSING' } },
                ],
              },
            },
          },
        },
      ],
    },
  },
  {
    tool: 'create_block',
    args: {
      componentType: 'Table',
      tempId: 't_table',
      name: 'Tickets table',
      placement: { parentBlockId: 't_stack' },
      props: [
        { path: 'appearance.gridLineAxis', value: 'both' },
        { path: 'appearance.emptyMessage', value: 'No tickets yet' },
      ],
    },
  },
  {
    tool: 'update_blocks',
    args: {
      edits: [
        {
          blockId: 't_table',
          ops: [
            { op: 'set', path: 'content.data', value: `{{ ${DS}['data']['objects'] }}` },
            { op: 'set', path: 'content.columnType', value: 'manual' },
            { op: 'set', path: 'content.identifier', value: { path: 'id', key: 'id' } },
            {
              op: 'set',
              path: 'content.columns',
              value: [
                {
                  id: '_k7m2p',
                  label: 'Title',
                  type: 'TEXT',
                  fieldKey: { path: 'properties.title', key: 'title' },
                  columnComponentProps: { appearance: { width: 320, weight: 'medium', align: 'left' } },
                },
                {
                  id: '_q4w9z',
                  label: 'Status',
                  type: 'TAG',
                  fieldKey: { path: 'properties.status', key: 'status' },
                  addOns: { colorMapping: {}, labelMapping: {} },
                  columnComponentProps: {
                    appearance: { width: 160, align: 'left', showDot: true, tagColorvariant: 'soft' },
                  },
                },
              ],
            },
            {
              op: 'set',
              path: 'visibility',
              value: {
                value: 'conditions',
                conditions: {
                  type: 'filter',
                  payload: {
                    operator: 'AND',
                    filters: [{ property: `{{ ${DS}['data'] }}`, filter: { operator: 'EXISTS' } }],
                  },
                },
              },
            },
          ],
        },
      ],
    },
  },
];

const write = await tools.call('apply_page_edits', { host: HOST, interfaceId: APP, agent: AGENT, pageId: PAGE, steps });
console.log('WRITE', JSON.stringify(write).slice(0, 4000));
await tools.close();
