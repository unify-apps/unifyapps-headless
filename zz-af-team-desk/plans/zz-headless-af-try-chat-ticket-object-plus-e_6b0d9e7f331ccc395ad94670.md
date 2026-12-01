---
nebula: 3
specId: "e_6b0d9e7f6169ec11745126cf"
mode: "sonic"
title: "zz-headless-af-try: chat ticket object plus callable intake automation"
owner: {"clientId":"c819d58e-2d71-4b8e-b648-6e2c79e859e8","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"object","name":"zz_af_chat_ticket (fields title string name required, status string)"},{"kind":"automation","name":"zz af chat ticket intake (callable, inputs title; creates one record with status new; returns record id; saved as draft, never deployed)"},{"kind":"object","name":"zz_af_chat_ticket"},{"kind":"automation","name":"zz af chat ticket intake"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "55561aab-9d47-4a6e-92a1-55d653923486"
pageDesign: 2
createdAt: "2026-11-30T16:04:15.866Z"
runningAt: "2026-11-30T16:04:16.191Z"
runner: {"clientId":"c819d58e-2d71-4b8e-b648-6e2c79e859e8","email":"shailendra.singh@unifyapps.com","claudeSessionId":"aftry4"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: zz-headless-af-try: chat ticket object plus callable intake automation

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | zz_af_chat_ticket |  | done | 1 |
| t2 | automation | zz af chat ticket intake | t1 | done | 1 |

### t1 · Create object zz_af_chat_ticket with fields title and status

Body:
Create a new custom object on tenant ai-factory.engineering.unifyapps.com in solution e_6b0d8beb6e722b2130100d89 (zz-headless-af-try).
Object display name: zz_af_chat_ticket.
Plural name: zz_af_chat_tickets.
Field 1: title, type string, used as the name field, required.
Field 2: status, type string, not required.
Do not create any other object, field or entity.
Read by name first (get_objects) and update instead of creating a second object if one already exists.

Proof: get_objects shows the object zz_af_chat_ticket with both fields title and status.
Result IDs: {"object":"obj_wdeis"}
Read back: get_objects: id obj_wdeis, name zz_af_chat_ticket, fields [title, status], required [title], version 0, missing []
Note: handover: object zz_af_chat_ticket id = obj_wdeis (for t2)
Note: speed: about 5 calls, ~2 minutes; apply_object_batch needed host in the JSON body

### t2 · Callable automation zz af chat ticket intake creating a ticket record

Body:
Create a new automation on tenant ai-factory.engineering.unifyapps.com in solution e_6b0d8beb6e722b2130100d89 (zz-headless-af-try).
Automation name: zz af chat ticket intake.
It is callable and takes one input: title.
It creates exactly one record in the object zz_af_chat_ticket with title set from the input and status set to new.
It returns the created record id.
Save it as a draft. Never deploy it.
Read by name first and update instead of creating a second automation.

Proof: One test run with title hello completes and get_records on zz_af_chat_ticket shows one record.
Result IDs: {"entity":"6b0d9f2002888121f0f07753"}
Read back: zz af chat ticket intake (6b0d9f2002888121f0f07753): compile_and_save_workflow returned ok:true, created true, version 0, "Workflow saved successfully at version 0."
Read back: zz af chat ticket intake: trigger CALLABLE callables/callables_from_automation, setup {title: string, required [title]}, result {recordId: string, required [recordId]}, 3 nodes 2 edges, terminal return, operation storage_by_unifyapps/storage_by_unifyapps_create_record
Read back: zz af chat ticket intake: get_workflow_best_practice_report score 100 (performance 100, usability 100, security 100), 84/84 checks passed, failing []
Read back: zz af chat ticket intake: trigger_workflow_run runId 6b0d9f24b081144895824151, runType workflow_test, triggerInput {title: hello} → status COMPLETED, 77 ms, output {"recordId":"e_6b0d9f248967072081019a29"}
Read back: zz af chat ticket intake: run node Create record output id e_6b0d9f248967072081019a29, properties {title: hello, status: new}, entityType obj_wdeis, version 0
Read back: zz_af_chat_ticket (obj_wdeis): get_records total 1, one row id e_6b0d9f248967072081019a29 properties {title: hello, status: new}
Note: speed: zz af chat ticket intake · waits: the caller (another automation, an interface or an agent) · runs: unknown (new automation, no live runs) · test runs new (77 ms, one run) · slowest step: Create record 6 ms (trigger node 70 ms) · reads: none — one write to zz_af_chat_ticket obj_wdeis, no read and no filter, no index needed
Note: handover: automation zz af chat ticket intake id = 6b0d9f2002888121f0f07753, callable input title (required string), output recordId (created zz_af_chat_ticket record id), saved as draft version 0, never deployed.
Note: feedback:
Bug: A storage create step written with the object's display name in \`object_type\` fails compile with \`storage.unknownObjectType\`, though the plan handover said the object name would work.
Context: Operation \`compile_and_save_workflow\` on a callable creating a record in object \`zz_af_chat_ticket\`; input \`object_type: "zz_af_chat_ticket"\` (the object's name); the tenant slug is \`obj_wdeis\`.
Where: mcp-tool
Evidence: compile_and_save_workflow answered severity error, rule \`storage.unknownObjectType\`, message "there is no Storage object \`zz_af_chat_ticket\` on this tenant. The run fails with \"ENTITY_TYPE with id zz_af_chat_ticket not found\". Use \`describe_storage_object\` to find the right slug, or tell the user the object the brief names does not exist yet." Replacing the value with \`obj_wdeis\` compiled and saved (version 0).
Cause: Confirmed: \`object_type\` accepts only the entity-type id (the \`obj_…\` slug), not the object's name; the handover text offering the name as an alternative is wrong.
Regression: Write a storage create step with \`object_type\` set to an object's display name and compile; it must fail and name the \`obj_…\` id to use, and pass with the id.
Note: Note: the batch's Report section names the report file \`.../batches/d94670-automation-agent-1-1.report.json\`, while the lead's message names \`.../work/report-t2.json\`; I wrote the lead's path and ran the lead's report command.
Note: Note: feedbacks/records.md was absent until this run created it; the plugin's feedback path was not pre-created in the solution folder.

