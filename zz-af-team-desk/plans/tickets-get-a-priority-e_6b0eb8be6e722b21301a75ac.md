---
nebula: 3
specId: "e_6b0eb8be89670720810b9758"
mode: "sonic"
title: "Tickets get a priority"
owner: {"clientId":"d5ebc506-6d4a-4a5f-a079-cb1763eb7a46","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"object","name":"zz_af_chat_ticket","id":"obj_wdeis"},{"kind":"automation","name":"zz af chat ticket intake","id":"6b0d9f2002888121f0f07753"},{"kind":"page","name":"Tickets","id":"e_6b0dac536169ec117451ddcf","app":"zz af team desk","appId":"zz-af-team-desk"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "977e967c-14b0-4ad0-8060-3603f4cbf169"
pageDesign: 2
createdAt: "2026-12-01T12:08:30.297Z"
runningAt: "2026-12-01T12:08:30.626Z"
runner: {"clientId":"d5ebc506-6d4a-4a5f-a079-cb1763eb7a46","email":"shailendra.singh@unifyapps.com","claudeSessionId":"aftry10"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: Tickets get a priority

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | zz_af_chat_ticket |  | done | 1 |
| t2 | automation | zz af chat ticket intake | t1 | done | 1 |
| t3 | page-bind | Tickets | t1 | done | 0 |
| t4 | page-review | Tickets | t3 | done | 1 |

### t1 · Add the priority field to the ticket object

Body:
Read: get_objects on the tenant for the object id obj_wdeis (zz_af_chat_ticket), asking for its definition and fields, and read the whole stored payload you get there, never a summary of it.
Done when: that object holds one added field named priority, type string, format single-select, with exactly the options low titled Low, medium titled Medium and high titled High, and it is not required.
Everything the object already has stays exactly as it is: title keeps its type and stays the name field and stays required, status keeps its type, and the object keeps its name, its plural name and its tags.
Apply the write once, on the version you read, changing only the schema and the form layout that this one added field needs; add no other field, no index and no setting.
Read back: get_objects on obj_wdeis, quoting the field list and the priority field's full JSON Schema with its three option codes, and confirm the field is absent from unmirroredFields.
Speed: waits nobody, it is a schema change · runs once · size 1 record today.
Report ids, readBack, unverified and notes.

Proof: get_objects on obj_wdeis shows the fields title, status and priority, with priority a single-select of low, medium and high and not required, and nothing under unmirroredFields.
Result IDs: {"entity":"obj_wdeis"}
Read back: obj_wdeis (zz_af_chat_ticket): get_objects after the write shows fields ["title","status","priority"], required ["title"], version 1
Read back: obj_wdeis priority: {"type":"string","title":"Priority","format":"single-select","oneOf":[{"const":"low","title":"Low"},{"const":"medium","title":"Medium"},{"const":"high","title":"High"}]} in both input and schema halves
Read back: obj_wdeis picklists: {"priority":["low","medium","high"]}
Read back: obj_wdeis unmirroredFields: []
Read back: obj_wdeis definition.input.layout ui:order: ["title","status","priority"]; columnCounts 3
Read back: obj_wdeis kept: name zz_af_chat_ticket, pluralName zz_af_chat_tickets, tags ["UnifyApps Headless"], title still string + nameField true + required, status still string, priority not in required
Note: speed: 2 calls (~2s) · schema change on a 1-record object · no read waits on it, no index needed, no index added
Note: Change check: zz_af_chat_ticket · priority field · read by none found (impact not run; the solution's ticketsFetch data source and ticket page are later plan tasks) · kept title type/nameField/required, status type, name, pluralName, tags
Note: Ripple: only this
Note: handover: obj_wdeis zz_af_chat_ticket now has priority as a single-select over the option consts low, medium, high (titles Low, Medium, High), optional; the form layout ui:order is title, status, priority

### t2 · Let the intake automation take a priority and default it to medium

Body:
Read: search_workflows for zz af chat ticket intake, then open_workflow on 6b0d9f2002888121f0f07753 and keep the code it returns, exactly as returned; also read the object obj_wdeis (zz_af_chat_ticket) and confirm it holds the field priority as a single-select of low, medium and high.
Done when: the callable trigger takes a second input named priority, type string, not required, beside the existing title input, which stays a required string; and the one record the automation creates in obj_wdeis carries priority set to the value the call sent, or to the literal medium when the call sends none.
Keep everything else as it is: the same automation name, the same single storage create step into obj_wdeis with status new, the same returned recordId, and the automation stays a draft.
Edit only the code open_workflow returned and save it once with the version that read gave you, changing no statement this task does not name; do not deploy it.
Read back: describe_callable_workflow on 6b0d9f2002888121f0f07753 quoting its parameter list, then two test runs, one that sends a priority and one that sends none, each with the record it made read back from obj_wdeis.
Speed: waits the caller, another automation, an interface or an agent · runs when it is called · size one record per call.
Report ids, readBack, unverified and notes.

Proof: describe_callable_workflow on 6b0d9f2002888121f0f07753 lists the inputs title and priority, and a test run that sends no priority stores a record whose priority reads medium while a run that sends high stores high.
Result IDs: {"entity":"6b0d9f2002888121f0f07753"}
Read back: zz af chat ticket intake 6b0d9f2002888121f0f07753: describe_callable_workflow parameters [{"name":"title","type":"string","required":true},{"name":"priority","type":"string","required":false}], count 2; outputs [{"name":"recordId","type":"string","required":true}]
Read back: zz af chat ticket intake 6b0d9f2002888121f0f07753: compile_and_save_workflow returned ok:true, "Workflow saved successfully at version 1.", created false, changes "this changed 2 statements (lines 16, 49)"
Read back: zz af chat ticket intake 6b0d9f2002888121f0f07753: search_workflows shows version 1, deployment null (still a draft), nodeCount 3
Read back: zz af chat ticket intake: test run 6b0eb987e6fad9796cf580ab status COMPLETED, 82 ms, STOP output {"recordId":"e_6b0eb988331ccc395ae22684"}, trigger output {"title":"zz af t2 proof high","priority":"high"}
Read back: zz af chat ticket intake: fetch_storage_records obj_wdeis record e_6b0eb988331ccc395ae22684 properties {"title":"zz af t2 proof high","priority":"high","status":"new"}
Read back: zz af chat ticket intake: test run 6b0eb98f7668cb5ee026044a status COMPLETED, 76 ms, STOP output {"recordId":"e_6b0eb98f6169ec11745a480f"}, trigger output {"title":"zz af t2 proof none"} (no priority key sent)
Read back: zz af chat ticket intake: fetch_storage_records obj_wdeis record e_6b0eb98f6169ec11745a480f properties {"title":"zz af t2 proof none","priority":"medium","status":"new"}
Read back: zz af chat ticket intake 6b0d9f2002888121f0f07753: best practice 100 (84 of 84 checks), no fix round needed, version 1
Read back: zz af chat ticket intake 6b0d9f2002888121f0f07753: open_workflow (version 0) returned code whose only changed statements are the callable setup (added priority string, not required) and the storage record (added priority), the one storage create into obj_wdeis with status new, the returned recordId and the name are unchanged
Unverified: Not re-checked: automation 6b0d94cd02888121f0efc89b · owner automation-agent · impact automation 6b0d9f2002888121f0f07753 --change input left it unknown ("entity-not-cached"); the check that would settle it is reading that automation's definition for a callables_call_automation into zz af chat ticket intake
Unverified: Not re-checked: ai-agent zz af team helper e_6b0dae83331ccc395ada16f2 · owner agent-builder · impact left it unknown ("its tools are not in the cache"); the check that would settle it is get_agent on e_6b0dae83331ccc395ada16f2 and reading its tool list for this automation's callable inputs
Note: speed: zz af chat ticket intake · waits: the caller (another automation, an interface or an agent) · runs: unknown, no deployed runs (deployment null), 2 test runs made · test runs 82 ms (before n/a, new) · slowest step: Trigger from automation 71 ms · reads: none; one obj_wdeis create write by object_type, no read to index
Note: Change check: zz af chat ticket intake 6b0d9f2002888121f0f07753 · callable setup and the storage create record.priority · read by automation 6b0d94cd02888121f0efc89b and ai-agent zz af team helper e_6b0dae83331ccc395ada16f2 (both unknown, see unverified) · kept name zz af chat ticket intake, description, the single storage_by_unifyapps_create_record into obj_wdeis with status new, the returned recordId, draft state, trigger type CALLABLE
Note: Ripple: only this (impact found 0 affected readers; the two unknown readers are listed in unverified)
Note: handover: zz af chat ticket intake 6b0d9f2002888121f0f07753 (version 1, draft) callable inputs are now title (string, required) and priority (string, optional); the storage create sets priority to the sent value, or the literal medium when the call sends none (formula =IF(ISBLANK({{n_wwuc5.outputs.priority}}), "medium", {{n_wwuc5.outputs.priority}}))
Note: handover: the automation is still a draft (deployment null, search_workflows deployment null), so a caller, interface or agent runs the deployed copy, which does not exist yet; the priority input is live only in test runs until a deploy task releases it
Note: the obj_wdeis create record uses the literal medium default in the record.record.priority formula, and only for a blank/absent input; a caller that sends low or high keeps it
Note: feedbacks/records.md does not exist in this solution folder, so no feedback record was written

### t3 · Show Priority as a column on the Tickets page

Body:
Read: the page Tickets, id e_6b0dac536169ec117451ddcf, in the app zz-af-team-desk, and read its stored configuration whole before you write, including its table block Tickets_table with its columns and its data source ticketsFetch.
Done when: that table holds one more column, after its Title and Status columns, labelled Priority, whose field key is the record field priority with the path properties.priority, and whose type shows a short value of that field.
Everything else on the page stays as it is: the Title column, the Status column, the table's data binding, its paging and its empty message, the loader, the error alert, the heading and the data source ticketsFetch, and the page stays a draft.
Take the codes from the object zz_af_chat_ticket, id obj_wdeis, where priority is a single-select of low, medium and high, and bind the column to that field; write once, on the page version you read.
Read back: the table block live, quoting its stored column list with the new Priority entry, and the page's platform best practice score.
Then take two shots of the page preview, at widths 1440 and 1366, read both images, and confirm the Priority column sits beside Title and Status and that the rest of the page is unchanged.
Report ids, readBack, unverified, notes, and the design report with both shot files.

Proof: The stored Tickets_table block lists a Priority column whose field key is properties.priority beside Title and Status, and both shots of the page preview at 1440 and 1366 show it.
Result IDs: {"entity":"e_6b0dac536169ec117451ddcf","app":"zz-af-team-desk","block.table":"b_nHjWq","block.heading":"b_ywFXn","block.state.loader":"b_C1zBq","block.state.error":"b_OrpB9","dataSource.ticketsFetch":"e_6b0dac926e722b213011eea3","column.priority":"_p7n3x"}
Read back: Tickets e_6b0dac536169ec117451ddcf: get_blocks b_nHjWq on the live page (page version 7) shows component.content.columns = Title (_k7m2p, TEXT, properties.title), Status (_q4w9z, TAG, properties.status), Priority (_p7n3x, TAG, properties.priority) — exactly three columns, in that order
Read back: Tickets e_6b0dac536169ec117451ddcf: the same live read shows content.data = {{ e_6b0dac926e722b213011eea3['data']['objects'] }}, addOns.page = {"type":"PAGE","size":50,"total":"{{ e_6b0dac926e722b213011eea3['data']['total'] }}"}, appearance.emptyMessage = "No tickets yet", rowSelection NONE, dataSourceIds [e_6b0dac926e722b213011eea3]
Read back: Tickets e_6b0dac536169ec117451ddcf: get_page_outlines view full shows version 7, blockCount 8 — heading b_ywFXn "Team tickets", loader b_C1zBq, alert b_OrpB9 and table b_nHjWq under Stack b_fGNL2; header_id and footer_id unchanged; the page is still a draft
Read back: Tickets e_6b0dac536169ec117451ddcf: best practice 98 of 100 (156 of 157 checks), gate exit 0, as the builder reported for this task
Unverified: The page review of t3 asked for a fix of the ticket list footer being cut at a 1366px window. The person has confirmed this is the platform's desktop layout, which is never narrower than 1440px, and not a page fault, so no page change was made for it and the finding is left open.
Unverified: Not re-checked: the 1366px shot the earlier review judged is no longer one of the widths the person wants the page judged at; the review is re-run at 1680 and 1440.
Note: handover: page e_6b0dac536169ec117451ddcf Tickets is version 7; its table b_nHjWq holds exactly the three columns Title (_k7m2p, TEXT, properties.title), Status (_q4w9z, TAG, properties.status) and Priority (_p7n3x, TAG, properties.priority) in that order, all reading data source ticketsFetch e_6b0dac926e722b213011eea3; no fourth column exists in the stored config.
Note: Change check: Tickets page e_6b0dac536169ec117451ddcf · block b_nHjWq Tickets_table · part content.columns (one entry inserted after Title and Status) · read by data source e_6b0dac926e722b213011eea3 (its dpOn names b_nHjWq for page size and offset) and by the page outline · kept the Title column, the Status column, content.data, addOns.page (PAGE, size 50, total binding), emptyMessage "No tickets yet", the loader b_C1zBq, the error alert b_OrpB9, the heading b_ywFXn and the data source ticketsFetch.
Note: Ripple: only this — the live read-back of the table, the page outline (blockCount still 8), the data source (dpOn still b_nHjWq) and the platform score show nothing else changed.
Note: Recorded by the lead after the person confirmed the cut pager at 1366px is the platform's desktop layout (a desktop page is never narrower than 1440px) and not a page fault; the review is re-run at 1680 and 1440.

### t4 · Review the Tickets page after the Priority column

Body:
Judge the page Tickets from its two shots and its outline, against its job and its planned design, as the person in that job opening it for the first time.
The change to judge: one Priority column now sits in the ticket table beside the Title and Status columns, and it reads the record field priority, a single-select of low, medium and high.
Read both shots the task you judge reported, at 1440 and 1366 px wide, and the page's outline, and name the block behind what you see.
Score each of the seven qualities one at a time, hierarchy, grouping, alignment, contrast, readability, consistency and states, and give every finding its where, its what, the part of the job or the design it gets in the way of, its severity and the quality it fails.
Judge only this page and this change: the heading, the Title column, the Status column, the loader, the error alert and the empty message are what the plan intended, and a row whose priority is still empty is not a fault of this change.
Report your verdict with its findings, most important first, at most eight.

Proof: The page review is recorded on this plan with a verdict, a score for each of the seven qualities, and its findings tied to the job, the design or a quality.
Result IDs: {"entity":"e_6b0dac536169ec117451ddcf"}
Read back: Tickets e_6b0dac536169ec117451ddcf: took and read my own two ua-browser shots at 1680 and 1440 px (page-1680.png and page-1440.png, outcome passed, finalUrl on the app's /p/0/interfaces/zz-af-team-desk/preview/tickets path, title 'Tickets \| zz af team desk \| Application') and the page outline (8 of 8 blocks: Typography Tickets_heading b_ywFXn, Loader Tickets_loading b_C1zBq, Alert Tickets_error b_OrpB9, Table Tickets_table b_nHjWq) -&gt; verdict pass, 1 finding (0 blocking, polish)
Read back: Tickets e_6b0dac536169ec117451ddcf: the outline names the block behind what I see, Table Tickets_table [b_nHjWq], whose three columns are Title _k7m2p (TEXT, 320), Status _q4w9z (TAG, 160) and the new Priority _p7n3x (TAG, 160, colorMapping low blue / medium warning / high error, labelMapping Low/Medium/High); the heading b_ywFXn, the loader b_C1zBq and the error alert b_OrpB9 sit on the same data source e_6b0dac926e722b213011eea3
Read back: Tickets e_6b0dac536169ec117451ddcf: in both shots the table header reads 'Title \| Status \| Priority' and the loaded rows show 'zz af t2 proof none / new / Medium (yellow dot)', 'zz af t2 proof high / new / High (red dot)', 'hello / new / (empty)', with 'Showing 1-3 of 3 rows' and the pager '1 of 1' whole and inside the panel's right border at both widths
Note: speed: about 9 minutes, 10 calls (2 ua-browser check shots, 2 image reads, 3 cache reads, claim, cookie, report)
Note: the tenant's own preview URL https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-af-team-desk/preview/tickets lands on the AI Factory home page ('New chat - AI Factory', finalUrl .../) and is not the app: the look host for this tenant is platform.engineering.unifyapps.com, and my two shots come from there
Note: handover: earlier finding about the pager cut at 1366px is withdrawn - at 1680 and 1440 the pager '1 of 1' is whole; the platform's desktop frame is never narrower than 1440px
Note: handover: the earlier finding of a blank trailing column to the right of Priority is still there in the new shots, and the outline shows the table configures exactly three columns (Title 320, Status 160, Priority 160), so the blank band is unused table width, not a fourth column

