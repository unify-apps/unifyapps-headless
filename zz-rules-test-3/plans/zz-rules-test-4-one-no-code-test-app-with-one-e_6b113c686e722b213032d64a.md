---
nebula: 3
specId: "e_6b113c676e722b213032d647"
mode: "sonic"
title: "zz-rules-test-4: one no-code test app with one page"
owner: {"clientId":"1976e91e-4a0c-4d81-894f-04672a7e62ed","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"zz-rules-test-4","id":"zz-rules-test-4"},{"kind":"page","name":"Hello","app":"zz-rules-test-4","appId":"zz-rules-test-4"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "28677054-ac53-4b3f-91af-46a09d197f70"
pageDesign: 2
createdAt: "2026-12-03T09:54:48.032Z"
runningAt: "2026-12-03T09:54:48.412Z"
runner: {"clientId":"1976e91e-4a0c-4d81-894f-04672a7e62ed","email":"shailendra.singh@unifyapps.com","claudeSessionId":"rules3"}
---
## Plan

Goal: zz-rules-test-4: one no-code test app with one page

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-rules-test-4 |  | pending | 0 |
| t2 | page-layout | Hello | t1 | pending | 0 |
| t3 | page-review | Hello | t2 | pending | 0 |

### t1 · Create the no-code app zz-rules-test-4 and store its look

Body:
Read: entity context app --name "zz-rules-test-4" --json and get_app_overview for app id zz-rules-test-4. If an app of that name or that id already exists, stop and report instead of creating a second one.
Done when: the no-code app zz-rules-test-4 exists with the app id zz-rules-test-4, its visibility is PRIVATE, and the App look line this task receives from the plan is stored where the platform reads it and read back.
Apply the write once: create the app with the id the plan fixed, then store the App look line the plan hands to this task - on the theme path with set_app_theme when the tenant serves it, otherwise as the look block in the app header with update_app_settings.
Do not create an object, an automation, a page, a data source or a published version in this task, and publish nothing. Do not read, edit, restyle or delete anything of the app zz-rules-test-3 that already sits on the tenant: it is out of scope for this task.
Read back: get_app_overview for the app id, and the stored look - get_app_theme with includeCssVars true, or the app header reading back with the app look marker at its start.
Report ids (the app id), readBack, unverified, notes: the App look line, the path taken, and any best practice exception: line.

Proof: get_app_overview answers the app zz-rules-test-4 with its id, and the stored app look reads back either from get_app_theme or from the app header starting with the app look marker.
Error: Asked the person: The app zz-rules-test-4 already exists on the tenant, made by someone else about a day before this plan (saved version 0: e_interface zz-rules-test-4 CREATED 2026-12-02T15:13:33Z by Shailendra), and it already holds a page Hello at /hello with a heading 'Rules test' and a line of text, and its own theme look (primary #2F4A56, Figtree) rather than this plan's look. The task body says to stop and report instead of creating a second one, and the person's rules for this run say to create nothing but this app, so I made no write at all. May I (a) store this plan's App look line on that existing app with set_app_theme and let the plan carry on, or (b) leave the app untouched and stop this plan? Either way I will not create a second app and will not delete or republish anything.

### t2 · Build the page Hello in zz-rules-test-4

Body:
Read: cache app zz-rules-test-4 and its pages. The app was created by the task this one waits on and holds no page yet; if its id is not zz-rules-test-4, stop and report.
Done when: the app holds exactly one page, named Hello, at the address /hello, and that page is the app's default page; on it a heading block reading "Rules test" sits first, one text block holding the single line "This page is a static test of the build rules." sits under it, and one button labelled "Say hi" sits under the text; the page uses no data source, no page variable, no object and no automation.
Apply the write once: create the page at /hello, add those three blocks in that page order, set the page as the app's default page, and take the text sizes, weights, gaps and radius for each block from the app look's own theme tokens.
Keep the page to those three things: add no other block, card, list, image, header or menu entry, and bind no action to the button, because this plan builds no automation. Work only inside the app zz-rules-test-4: the app zz-rules-test-3 that already sits on the tenant is not touched.
Read back: get_page_outlines and get_blocks for the page (each block by name and in page order), get_page_paths for /hello, and get_navigation for defaultPageId.
Report ids (the page id and each block id), readBack, unverified, notes: the page's best practice score and each best practice exception: line.

Proof: get_page_outlines and get_blocks show the heading "Rules test", the line of text and the button "Say hi" in that order on the page Hello at /hello, and get_navigation answers this page as defaultPageId [visual].

### t3 · Review the page Hello against its job

Body:
Read the job and design lines the plan hands to this task, and the two shots the app builder took of the page.
Done when: you have judged those shots against the job, as the person in it - for whoever checks the build, at a desk, once, asking does the test app show its heading, its line and its button - and said plainly whether the heading reads "Rules test", whether one line of text sits under it, and whether a button labelled "Say hi" sits under the text, in that order.
Judge only what the shots show: the words, their order, the button's label, and whether the page holds anything the request did not ask for.
Expect nothing more of this page: it is one static screen, so no list, no data, no empty state and no error state is missing from it.
Report ok or not ok with the finding lines, the two shot paths, unverified and notes.

Proof: The reviewer's two shots show the heading, the line of text and the button in order, and its finding lines say the page matches its job.

