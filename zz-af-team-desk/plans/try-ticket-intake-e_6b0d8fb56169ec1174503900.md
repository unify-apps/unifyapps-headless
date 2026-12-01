---
nebula: 3
specId: "e_6b0d8fb56e722b2130104e8e"
mode: "sonic"
title: "Try ticket intake"
owner: {"clientId":"4fd13c4c-e50a-44b4-90d7-87e925633d49","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"object","name":"zz_af_try_ticket"},{"kind":"automation","name":"zz af try ticket intake"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "19b235bb-24f2-4c4e-8760-a88a1cfbf984"
pageDesign: 2
createdAt: "2026-11-30T15:01:09.711Z"
runningAt: "2026-11-30T15:01:10.008Z"
runner: {"clientId":"4fd13c4c-e50a-44b4-90d7-87e925633d49","email":"shailendra.singh@unifyapps.com","claudeSessionId":"aftry1"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: Try ticket intake

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | zz_af_try_ticket |  | done | 1 |
| t2 | automation | zz af try ticket intake | t1 | done | 1 |

### t1 · Create the zz_af_try_ticket object

Body:
Search the live objects for zz_af_try_ticket first. If it exists, read it and change nothing that is not listed here.
Create the custom object zz_af_try_ticket in the default store.
Field title: text, required, displayed as the record label.
Field status: text, optional.
Report the object id the platform returns.

Proof: A read of zz_af_try_ticket shows the title and status fields, with title required.
Result IDs: {"entity":"obj_o8t8x"}
Read back: zz_af_try_ticket obj_o8t8x: get_objects shows fields title (required) and status
Note: speed: zz_af_try_ticket · reads: none · writes: one record per call · index: none needed

### t2 · Create the zz af try ticket intake automation

Body:
Search for an automation named zz af try ticket intake first. If it exists, edit it instead of creating another.
It is a callable automation that takes one required text input, title.
It writes one record into the object zz_af_try_ticket with title set to the input title and status set to the text new, then returns the new record id.
Use the object id that the t1 report gives.
Save it and test-run the saved draft once with the title hello. Do not deploy it.

Proof: One test run with the title hello is COMPLETED, and a read of zz_af_try_ticket shows one record with title hello and status new.
Result IDs: {"entity":"6b0d8fdeb08114489581493f"}
Read back: zz af try ticket intake 6b0d8fdeb08114489581493f: compile_and_save_workflow returned ok:true, created:true, version 0, "Workflow saved successfully at version 0."
Read back: zz af try ticket intake 6b0d8fdeb08114489581493f: get_workflow_best_practice_report score 100 (performance 100, usability 100, security 100), 84 of 84 checks passed, failing []
Read back: zz af try ticket intake 6b0d8fdeb08114489581493f: trigger_workflow_run workflow_test run 6b0d8fe5b0811448958149f5 status COMPLETED, all 3 nodes COMPLETED, output id e_6b0d8fe56169ec1174503cad
Read back: zz_af_try_ticket obj_o8t8x: get_records total 1, record e_6b0d8fe56169ec1174503cad properties {"title":"hello","status":"new"}
Unverified: not deployed, by the task
Note: speed: zz af try ticket intake · reads: search_workflows (0 hits) · writes: one record per run · index: none needed
Note: handover: task named the describe_storage_object argument object_type but the tool's schema field is objectType; the object_type spelling is the workflow node's input, not the MCP tool's.

