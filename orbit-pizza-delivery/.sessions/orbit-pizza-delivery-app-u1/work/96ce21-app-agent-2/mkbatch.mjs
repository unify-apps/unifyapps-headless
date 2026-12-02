import fs from 'node:fs';
const W = process.argv[2];
const layout = JSON.parse(fs.readFileSync(`${W}/layoutA.json`, 'utf8'));
const nodes = ['blocks/stack','blocks/typography','blocks/button','blocks/loader','blocks/repeatable','blocks/card','concepts/blocks','concepts/appearance-styles','concepts/icon-names','ai-editing/batch-edits','ai-editing/creating-blocks','ai-editing/condition-objects','actions/control-data-source','actions/set-local-storage','actions/navigate-to-page','concepts/data-sources','blocks/icon'];
const batch = [
  { tool: 'get_app_builder_knowledge', args: { nodes, agent: '96ce21-app-agent-2', have: [] } },
  { tool: 'apply_page_edits', args: { host: 'https://orbit.uat.unifyapps.com', interfaceId: 'orbit-pizza-delivery', agent: '96ce21-app-agent-2', pageId: layout.pageId, expectedVersions: layout.expectedVersions, steps: layout.steps } },
];
fs.writeFileSync(`${W}/batch-layout.json`, JSON.stringify(batch));
console.log('written', batch.length);
