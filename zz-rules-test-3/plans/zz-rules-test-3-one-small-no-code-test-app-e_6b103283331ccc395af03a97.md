---
nebula: 3
specId: "e_6b103283331ccc395af03a92"
mode: "sonic"
title: "zz-rules-test-3 — one small no-code test app"
owner: {"clientId":"86051235-d2f9-422f-a353-d4c467f490e7","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"zz-rules-test-3","id":"zz-rules-test-3"},{"kind":"page","name":"Hello","id":"Hello"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "634979d1-e9a6-4451-84a8-5442c5673b6f"
pageDesign: 2
createdAt: "2026-12-02T15:00:19.265Z"
runningAt: "2026-12-02T15:00:19.567Z"
runner: {"clientId":"86051235-d2f9-422f-a353-d4c467f490e7","email":"shailendra.singh@unifyapps.com","claudeSessionId":"zzr3"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: zz-rules-test-3 — one small no-code test app

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-rules-test-3 |  | done | 1 |
| t2 | page-layout | Hello | t1 | done | 1 |
| t3 | page-review | Hello | t2 | done | 1 |

### t1 · Create the no-code app zz-rules-test-3

Body:
Create one no-code app on ai-factory.engineering.unifyapps.com named exactly zz-rules-test-3.
It is a config-only page-builder app, not a code app and not a mobile app.
Create only the app itself: this task makes no page, no object, no automation and no connection.
No objects are allowed on this solution, so the app must not get any data source or storage object.
Do not publish, do not deploy, and do not delete or rename anything that already exists.
Read back the app you created and report its id and its exact name.

Proof: The app zz-rules-test-3 exists on the tenant with that exact name, read back by id, and is not published.
Result IDs: {"entity":"zz-rules-test-3"}
Read back: zz-rules-test-3: create_app returned {"created": true, "appId": "zz-rules-test-3", "entity": {"id": "zz-rules-test-3", "entityType": "e_interface", "properties": {"type": "application", "name": "zz-rules-test-3", "standard": false}}
Read back: zz-rules-test-3: get_app_overview returned {"ok": true, "interfaceId": "zz-rules-test-3", "name": "zz-rules-test-3", "appType": "WEB", "mode": "config", "access": "PRIVATE", "baseDeviceVariant": "desktop", "dataSourceCount": 0}
Read back: zz-rules-test-3: get_page_paths returned {"ok": true, "version": 1, "legacyFlatMode": true, "pages": [{"pageId": "e_global_zz-rules-test-3", "slug": "global-page-of-zz-rules-test-3"}]} — only the platform's own global page, no page created by this task
Read back: zz-rules-test-3: list_interface_versions {"kind": "published"} returned {"interfaceId": "zz-rules-test-3", "kind": "published", "versions": []} — the app is not published
Note: handover: app zz-rules-test-3 is WEB, manifest.mode config, access PRIVATE, id/interfaceId zz-rules-test-3; its only component is the platform global page e_global_zz-rules-test-3
Note: builder URL: https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-rules-test-3/overview
Note: speed: 41s, 6 tenant calls (1 get_app_overview miss-read, 1 create_app, 1 get_app_overview, 1 get_page_paths, 1 list_interface_versions, 1 get_app_settings)
Note: no objects, automations, connections, data sources or pages were created; nothing published, deployed, deleted or renamed

### t2 · Add the one page Hello with heading and one line of text

Body:
In the app zz-rules-test-3, create exactly one page named Hello.
The page holds a heading whose text is exactly: Rules test
Under the heading put one short line of plain text, one sentence, no images, no buttons, no forms and no data-bound components.
Keep it simple and readable at desktop widths; it is a rules test page, not a showcase.
Do not add a second page, do not add an object-backed list or any data source, and do not publish the app.
Read the page back afterwards and report the page id, its name, the heading text and the text line.

Proof: Page Hello exists in app zz-rules-test-3, read back, showing the heading "Rules test" and one short line of text under it; app left unpublished.
Result IDs: {"entity":"Hello","page":"e_6b10333589670720811bc46f","app":"zz-rules-test-3","block.content":"b_lma0O","block.heading":"b_ss2YF","block.text":"b_TGVFF"}
Read back: Hello (e_6b10333589670720811bc46f): get_page_outlines {view: "tree"} returned pageName "Hello", kind "PAGE", version 1, blockCount 6, tree root_id -&gt; b_lma0O (helloContent, Stack) -&gt; [b_ss2YF (pageHeading, Typography, text "Rules test"), b_TGVFF (pageText, Typography, text "This is a simple test page, built to check that the rules ar…")]; header_id and footer_id still visibility false with no children
Read back: Hello (e_6b10333589670720811bc46f): get_blocks on b_ss2YF returned component.content.value "Rules test", component.content.type "PLAIN_TEXT", component.appearance.variant "display-md", component.appearance.weight "bold", component.appearance.color "text-primary", visibility {value: true}
Read back: Hello (e_6b10333589670720811bc46f): get_blocks on b_TGVFF returned component.content.value "This is a simple test page, built to check that the rules are honoured.", component.content.type "PLAIN_TEXT", component.appearance.variant "para-md", component.appearance.color "text-secondary", visibility {value: true}
Read back: Hello (e_6b10333589670720811bc46f): get_blocks on b_lma0O returned component.content.blockIds [b_ss2YF, b_TGVFF, __PLACEHOLDER__] and component.appearance.styles {width: w-full, maxWidth: max-w-[640px], padding: p-3xl, gap: gap-lg}
Read back: zz-rules-test-3: get_page_paths returned pages [{pageId e_global_zz-rules-test-3, slug global-page-of-zz-rules-test-3, address /global-page-of-zz-rules-test-3}, {pageId e_6b10333589670720811bc46f, slug hello, address /hello}] — exactly one new page, no second page
Read back: zz-rules-test-3: list_interface_versions {kind: "published"} returned {"versions": []} — the app is still unpublished
Note: handover: page Hello id e_6b10333589670720811bc46f, slug /hello; block.content b_lma0O (Stack helloContent), block.heading b_ss2YF (Typography pageHeading, "Rules test"), block.text b_TGVFF (Typography pageText); the page has no page variables, no functions, no data sources and no events, so a bind has nothing to bind
Note: handover: app zz-rules-test-3 is WEB, mode config, access PRIVATE; its pages are the platform global page e_global_zz-rules-test-3 and Hello e_6b10333589670720811bc46f; it is still unpublished (list_interface_versions published = [])
Note: speed: 640s and 14 tenant calls (cache read 1, knowledge reads 4, create_pages 1, apply_page_edits 2 refused + 1 stored, read-backs 4, shots 2, publish check 1)
Note: Change check: zz-rules-test-3 · app record (entityDetailsMap/interfacePageIdVsSlugMap gained the Hello page) · read by get_page_paths and get_app_overview · kept the app id, WEB type, config mode and PRIVATE access
Note: Ripple: only this — no other page, object, automation or data source reads page Hello; the app record only gained the new page's address
Note: no data source, no object, no automation, no connector and no publish were made or touched
Note: the page writes went through one process that read the sheets and wrote in the same call: two separate $TC apply_page_edits calls were refused for 'you have not been sent this page' even after the sheets were read in earlier $TC calls, because each $TC call is a fresh bridge process and a builder's token list lives only for the life of that process; the single-process read+write script stored the batch unchanged
Note: best practice score for Hello: 98/100 (156 of 157 checks passed); the one failing check is CHECK_88 'All pages should have a document title set' — a page-settings key, not part of this task's ask
Note: feedback:\nBug: A builder that reads its knowledge sheets with the $TC CLI and then calls apply_page_edits with $TC is refused forever with 'you have not been sent this page', because each $TC invocation is a fresh bridge process and the bridge's per-builder knowledge-token list lives only for the life of that process.\nContext: Tenant ai-factory.engineering.unifyapps.com, app zz-rules-test-3, page Hello; four $TC knowledge reads returned the sheets with tokens, then two $TC apply_page_edits calls with the same agent were refused with sheetsToRead naming sheets just read.\nWhere: UnifyApps Headless (scripts/tool-calls.mjs + scripts/mcp-bridge.mjs token list)\nEvidence: node scripts/tool-calls.mjs application-builder get_app_builder_knowledge '{...,"agent":"f03a97-app-agent-2"}' then, in a separate process, node scripts/tool-calls.mjs application-builder apply_page_edits '{...,"agent":"f03a97-app-agent-2","argsFile":...}' → {"ok":false,"error":"2 of 2 step(s) failed … this write needs pages you have not proved a read of"}; the same read and write inside one openTools() process returned {"ok":true,"created":[b_lma0O, b_ss2YF, b_TGVFF]}.\nCause: Confirmed: the bridge keeps knowledge tokens in memory per process, and a CLI call starts and ends its own bridge.\nRegression: Two separate node scripts/tool-calls.mjs calls refuse the write; both inside one openTools() process succeed.

### t3 · Review the page Hello from its pictures

Body:
Review the page Hello of the app zz-rules-test-3 without changing anything.
It must show the heading "Rules test" and exactly one short line of plain text beneath it, and nothing else of substance.
It must have no data-bound component, no object-backed list, no form and no image.
Take your two pictures of the page preview the way your own instructions say and judge what the shots show.
Report ok or the findings, and never publish the app or change the page.

Proof: A review report on Hello naming what the two shots show: the heading text, the one text line, and that the page is left unpublished.
Result IDs: {"entity":"Hello","page":"e_6b10333589670720811bc46f","app":"zz-rules-test-3"}
Read back: Hello: ua-browser shot page-1680.png (1680px wide) passed, finalUrl https://platform.engineering.unifyapps.com/p/0/interfaces/zz-rules-test-3/preview/hello, title "Hello \| zz-rules-test-3 \| Application", showing the heading "Rules test" and the one line "This is a simple test page, built to check that the rules are honoured." and nothing else of substance
Read back: Hello: ua-browser shot page-1440.png (1440px wide) passed, finalUrl https://platform.engineering.unifyapps.com/p/0/interfaces/zz-rules-test-3/preview/hello, showing the same heading "Rules test" and text line, no data-bound component, list, form or image
Read back: Hello: list_interface_versions kind published returned versions [] — app is unpublished, nothing was published or changed
Note: speed: 20s and 6 calls (cache outline, 2 cache blocks reads, cookie write, 2 ua-browser shots, 2 version reads)
Note: evidence: both shots taken with ua-browser at 1680x945 and 1440x834, outcome passed, screenshots written to $W/f03a97-page-reviewer-1/shots-review-t3/
Note: cache outline e_6b10333589670720811bc46f shows 6 blocks: root Stack, b_lma0O Stack helloContent, b_ss2YF Typography pageHeading, b_TGVFF Typography pageText, plus hidden header_id and footer_id; no data sources on the page
Note: cache blocks pageHeading: Typography b_ss2YF content PLAIN_TEXT value "Rules test"; pageText: Typography b_TGVFF content PLAIN_TEXT value "This is a simple test page, built to check that the rules are honoured."

