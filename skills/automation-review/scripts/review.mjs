#!/usr/bin/env node
// Reviews one automation and the automations it calls, from files only. Nothing here touches a tenant.
//   node review.mjs <fetch.mjs folder | definition.json> [--json <file>]
// A folder is the output of fetch.mjs. A file is one saved automation definition.
// It prints the verdict first, then the findings. The exit code is 0 whenever the review ran, whatever
// the verdict, and 1 only when the input cannot be read.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nodesById } from './ar-common.mjs';
import { facts } from './ar-facts.mjs';
import { notVerified } from './review-coverage.mjs';
import { needsRead } from './review-hints.mjs';
import { loadInput } from './review-load.mjs';
import { mark, measure } from './review-performance.mjs';
import { counts, mergeGetScore, sortFindings, tag, verdict } from './review-merge.mjs';
import { render } from './review-report.mjs';
import { scriptFindings } from './review-scripts.mjs';
import { tenantFacts } from './review-tenant.mjs';
import { LOOPS, enclosingLoops, res } from './wf-review.mjs';

function reviewAutomation({ automation, bundle }) {
  const findings = scriptFindings({ workflow: automation.workflow, doc: automation.doc, bundle });
  return [tag({ findings, automation }), facts(automation.workflow)];
}

/** Node ids of the steps inside a loop body: the run store keeps only the loop's last pass for them. */
function loopNodes(workflow) {
  const byId = nodesById(workflow);
  return (workflow.nodes || []).filter(node => !LOOPS.has(res(node)) && enclosingLoops(node, byId).length)
    .map(node => node.id);
}

/** The Get Score rows, or null when the product did not answer. */
function productRows(files) {
  const bpc = files?.bpc || {};
  return Array.isArray(bpc.issues) ? bpc.issues : null;
}

export function review(source) {
  const { root, callees, files } = loadInput(source);
  const automations = [root, ...callees];
  const bundle = Object.fromEntries(automations.map(automation => [automation.id, new Set((automation.workflow.nodes || []).map(res))]));
  const reviewed = new Map(automations.map(automation => [automation.id, reviewAutomation({ automation, bundle })]));

  const rows = productRows(files);
  let rootFindings = reviewed.get(root.id)[0];
  if (rows !== null) rootFindings = mergeGetScore({ findings: rootFindings, rows, byId: nodesById(root.workflow), automation: root });
  const blocks = [rootFindings, ...callees.map(callee => reviewed.get(callee.id)[0])];
  const doc = root.doc && typeof root.doc === 'object' && !Array.isArray(root.doc) ? root.doc : {};
  const deployment = doc.deploymentState || {};
  const measured = measure(files?.timing || {}, { loopNodes: loopNodes(root.workflow),
    currentDeployedId: deployment.deployedDefinitionId ?? null, draftVersion: doc.version ?? null,
    deployedWorkflowVersion: deployment.workflowVersion ?? null, standard: Boolean(doc.standard) });
  const findings = mark(blocks.flatMap(sortFindings));

  const factsById = Object.fromEntries([...reviewed].map(([id, [, automationFacts]]) => [id, automationFacts]));
  if (files !== null) factsById[root.id] = { ...factsById[root.id], tenant: tenantFacts({ files, rootId: root.id }) };
  const hints = automations.flatMap(automation => needsRead({
    automationId: automation.id, automationName: automation.name, facts: reviewed.get(automation.id)[1] }));
  const manifest = files?.manifest || {};
  const score = files?.bpc?.score ?? null;
  return {
    verdict: verdict(findings), counts: counts(findings),
    automation: { id: root.id, name: root.name, host: manifest.host ?? null, version: manifest.version ?? null,
      deployment: manifest.deployment ?? null, callees: callees.map(callee => ({ id: callee.id, name: callee.name })) },
    getScore: score,
    findings, facts: factsById, needsRead: hints,
    ...(measured ? { performance: measured } : {}),
    notVerified: notVerified({ gaps: manifest.notVerified || [], hasProduct: rows !== null,
      hasScore: score !== null, hasCallees: callees.length > 0 }),
  };
}

function parseArgs(argv) {
  const args = { source: null, out: null };
  for (let at = 0; at < argv.length; at += 1) {
    if (argv[at] === '--json') {
      args.out = argv[at += 1];
      if (!args.out) throw new Error('--json needs a file');
    } else if (!args.source && !argv[at].startsWith('--')) args.source = argv[at];
    else throw new Error(`unknown argument ${argv[at]}`);
  }
  if (!args.source) throw new Error('usage: review.mjs <fetch.mjs folder | definition.json> [--json <file>]');
  return args;
}

export function main(argv = process.argv.slice(2), { write = text => process.stdout.write(text) } = {}) {
  const args = parseArgs(argv);
  const result = review(args.source);
  write(`${render(result)}\n`);
  if (args.out) fs.writeFileSync(args.out, `${JSON.stringify(result, (key, value) => (value instanceof Set ? [...value] : value), 2)}\n`);
  return 0;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
