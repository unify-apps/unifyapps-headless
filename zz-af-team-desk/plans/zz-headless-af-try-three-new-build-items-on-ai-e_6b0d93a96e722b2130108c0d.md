---
nebula: 3
specId: "e_6b0d93a96e722b2130108c07"
mode: "sonic"
title: "zz-headless-af-try: three new build items on ai-factory.engineering.unifyapps.com"
owner: {"clientId":"3e20066e-215a-4dbc-8fc9-e99c674fd663","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"object","name":"zz_af_team_ticket (plural zz_af_team_tickets)"},{"kind":"automation","name":"zz af team echo"},{"kind":"automation","name":"zz af team ticket intake"},{"kind":"object","name":"zz_af_team_ticket"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "931b1906-5ae4-4a51-9050-107b9a6a7fa3"
pageDesign: 2
createdAt: "2026-11-30T15:18:01.250Z"
runningAt: "2026-11-30T15:18:01.600Z"
runner: {"clientId":"3e20066e-215a-4dbc-8fc9-e99c674fd663","email":"shailendra.singh@unifyapps.com","claudeSessionId":"aftry3"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: zz-headless-af-try: three new build items on ai-factory.engineering.unifyapps.com

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | zz_af_team_ticket |  | done | 1 |
| t2 | automation | zz af team echo |  | done | 1 |
| t3 | automation | zz af team ticket intake | t1 | done | 1 |

### t1 · Create object zz_af_team_ticket

Body:
Create ONE new object in solution e_6b0d8beb6e722b2130100d89 on tenant ai-factory.engineering.unifyapps.com.
Object name: zz_af_team_ticket, plural name zz_af_team_tickets.
Field title: type string, the name field of the object, required.
Field status: type string.
First read the live object list with get_objects: if zz_af_team_ticket already exists, update it instead of creating a second one.
Create only this object; create no records, automations, apps or pages.
Report the object id and the field list you read back from the platform.

Proof: get_objects shows object zz_af_team_ticket with both fields title (string, name field, required) and status (string).
Result IDs: {"entity":"obj_8ihei"}
Read back: zz_af_team_ticket obj_8ihei: search kind=object query=zz_af_team_ticket answered total 1, results[0].name zz_af_team_ticket, results[0].id obj_8ihei, standard false
Read back: zz_af_team_ticket obj_8ihei: get_objects parts[fields,fieldDefinitions,settings,indexes,definition] answered name zz_af_team_ticket, version 0, fields ["title","status"], required ["title"], unmirroredFields []
Read back: zz_af_team_ticket obj_8ihei: get_objects fieldDefinitions.title input/schema {"type":"string","title":"Title","nameField":true,"searchable":true,"sortable":true}
Read back: zz_af_team_ticket obj_8ihei: get_objects fieldDefinitions.status input/schema {"type":"string","title":"Status","sortable":true}
Read back: zz_af_team_ticket obj_8ihei: get_objects settings.details {"name":"zz_af_team_ticket","pluralName":"zz_af_team_tickets","description":"A team ticket: a short title and its status.","tags":["UnifyApps Headless"]}, settings.data.store MONGO
Read back: zz_af_team_ticket obj_8ihei: get_objects indexes [{"name":"zz_af_team_ticket_status","fields":[{"field":"status","direction":"asc"}],"status":"SUCCESS"}]
Read back: zz_af_team_ticket obj_8ihei: get_records limit 1 answered total 0 (object created with no records, as the task says)
Note: speed: zz_af_team_ticket · 0 records, grows one row per intake run (event-shaped) · reads: ticket list filtered by status, sorted by mTm → index zz_af_team_ticket_status (status asc) ; read by record id (get_records recordIds / intake returns record id) → system id index · indexes: zz_af_team_ticket_status status asc SUCCESS · left without an index: a text search over title (CONTAINS) would scan every row — not used by this solution yet, so left unindexed
Note: handover: t1 created object zz_af_team_ticket, object id obj_8ihei, fields title (string, nameField, required) and status (string); the intake automation zz af team ticket intake should write records into objectId obj_8ihei with properties title (required) and status (e.g. "new").
Note: Used planned id style OBJ_&lt;slug&gt;: the tenant's own objects use obj_&lt;5&gt; (e.g. zz_af_try_ticket obj_o8t8x); the task named no planned id, so the platform minted obj_8ihei.
Note: record count read with get_records limit 1 as object-performance § 2 asks; total 0 on MONGO is a real 0.

### t2 · Create callable automation zz af team echo

Body:
Create ONE new callable automation in solution e_6b0d8beb6e722b2130100d89 on tenant ai-factory.engineering.unifyapps.com.
Automation name exactly: zz af team echo.
It takes one text input named title.
It returns that same title value in the result field named echo.
Save it as a draft; do not deploy it and do not publish it.
First read by name: if an automation with this name already exists, update it instead of creating a second one.
Then run one test run with title hello and report the run output.

Proof: One test run with title hello completes and returns hello in the result field echo.
Result IDs: {"entity":"6b0d93d242c91b76d3465b99"}
Read back: zz af team echo 6b0d93d242c91b76d3465b99: compile_and_save_workflow ok:true, created:true, version 0, "Workflow saved successfully at version 0.", summary "2 nodes, 1 edges, nesting depth 0 \| trigger CALLABLE callables/callables_from_automation \| terminal return"
Read back: zz af team echo 6b0d93d242c91b76d3465b99: search_workflows nameContains "zz af team echo" answered this workflowId, name "zz af team echo", version 0, deployment null, nodeCount 2 — saved as a draft, not deployed, not published
Read back: zz af team echo 6b0d93d242c91b76d3465b99: open_workflow returned trigger callable setup {type object, properties {title {type string, title Title}}, required ["title"]} and result {type object, properties {echo {type string, title Echo}}}, body \`return { echo: t.title };\`
Read back: zz af team echo 6b0d93d242c91b76d3465b99: best practice 100 (84 of 84 checks), no fix round needed, version 0
Read back: zz af team echo 6b0d93d242c91b76d3465b99: test run 6b0d93f742c91b76d3465fc1 runType workflow_test triggerInput {"title":"hello"} answered ok:true, status COMPLETED, executionTimeMs 29, output {"echo": "hello"}
Read back: zz af team echo 6b0d93d242c91b76d3465b99: run node read-back — "Trigger from automation" START COMPLETED output {"title": "hello"} ; "Respond to automation" STOP COMPLETED definitionInput {"result": {"echo": "{{ n_ke1lx.outputs.title }}"}} output {"echo": "hello"}
Read back: zz af team echo 6b0d93d242c91b76d3465b99: draft state from search_workflows deployment null (no deployedVersion, no definitionVersion, no deployedAt) — saved draft only
Note: speed: zz af team echo · waits: the caller (another automation or a page) · runs: unknown, created this task, no live runs · test runs 29 ms (new) · slowest step: Trigger from automation 28 ms (platform start) · reads: none — no storage, connector or callable read; one return node · indexes: none needed
Note: handover: t2 created callable automation "zz af team echo", workflowId 6b0d93d242c91b76d3465b99, version 0, deployment null (draft, not deployed). Contract: input title (string, required), result field echo (string). Call it with callables/callables_call_automation passing {"title": "&lt;text&gt;"}; the answer is {"echo": "&lt;same text&gt;"}.
Note: Not deployed and not published, as the task body says; the draft version tested is version 0.
Note: Best practice score read once from get_workflow_best_practice_report on the saved version 0: score 100, passedChecks 84 of totalChecks 84, failing [] — no fix round made.
Note: handover: a SECOND automation carries the same name "zz af team echo", id 6b0d93d042c91b76d3465b6e, version 0, deployment null, modifiedTime 1796051920741 (2026-11-30T15:18:40.741Z), nodeCount 2. It is my own: my first compile_and_save_workflow call (its reply was cut by a pipe, so its workflowId was not read) created it, and the repeat of the same create call one second later (15:18:42.986Z) created this task's entity 6b0d93d242c91b76d3465b99 — two create calls with no workflowId make two automations, as the agent file says. Nothing was deleted: the tenant tool set has no delete tool for automations, and this task's body names no delete. This task's entity is 6b0d93d242c91b76d3465b99; the twin 6b0d93d042c91b76d3465b6e is unused and should be removed by whoever may (a person, on the tenant's Workflows screen).
Note: inspect_workflow_run asks for workflowId and runType as well as runId; trigger_workflow_run's answer alone already carries status, nodeExecutions and the run's output, so no second read was needed for the first run.

### t3 · Create callable automation zz af team ticket intake

Body:
Create ONE new callable automation in solution e_6b0d8beb6e722b2130100d89 on tenant ai-factory.engineering.unifyapps.com.
Automation name exactly: zz af team ticket intake.
It takes one text input named title.
It creates exactly one record in object zz_af_team_ticket using the object id that task t1 reported, with field title set to the given title and field status set to new.
It returns the id of the record it created.
Save it as a draft; do not deploy it and do not publish it.
First read by name: if an automation with this name already exists, update it instead of creating a second one.
Then run one test run with title hello and report the run output and the created record id.

Proof: One test run with title hello completes and get_records on zz_af_team_ticket shows one record.
Result IDs: {"entity":"6b0d94cd02888121f0efc89b"}
Read back: zz af team ticket intake 6b0d94cd02888121f0efc89b: compile_and_save_workflow returned ok:true, created true, version 0
Read back: zz af team ticket intake 6b0d94cd02888121f0efc89b: search_workflows answered total 1, deployment null (draft, never deployed)
Read back: zz af team ticket intake 6b0d94cd02888121f0efc89b: best practice 100 (84 of 84 checks), no fix round needed, version 0
Read back: zz af team ticket intake 6b0d94cd02888121f0efc89b: trigger_workflow_run runId 6b0d94d268822844a77d9dc5 status COMPLETED, executionTimeMs 72, output {recordId: e_6b0d94d2331ccc395ad8a975}
Read back: zz af team ticket intake 6b0d94cd02888121f0efc89b: Create record node output id e_6b0d94d2331ccc395ad8a975, properties {title: hello, status: new}
Read back: zz_af_team_ticket obj_8ihei: get_records answered total 1, records[0].id e_6b0d94d2331ccc395ad8a975, records[0].properties {title: hello, status: new}
Note: speed: zz af team ticket intake · waits: another automation/agent caller · runs: new automation, no live runs yet · test runs 72 ms (new) · slowest step: Trigger from automation 63 ms · reads: none (single create)
Note: created record id: e_6b0d94d2331ccc395ad8a975 (title hello, status new)
Note: draft: yes — search_workflows deployment is null, nothing deployed or published
Note: raw get_records: {"objectId":"obj_8ihei","records":[{"id":"e_6b0d94d2331ccc395ad8a975","properties":{"title":"hello","status":"new"}}],"total":1}
Note: surprise: automation-code search_workflows refused the first call with 'search_workflows needs nameContains or tag' until nameContains was used
Note: surprise: object get_records requires both host and objectId; a call with only objectType was refused

