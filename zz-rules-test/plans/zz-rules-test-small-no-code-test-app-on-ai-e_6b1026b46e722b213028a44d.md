---
nebula: 3
specId: "e_6b1026b3331ccc395aefbae3"
mode: "sonic"
title: "zz-rules-test — small no-code test app on ai-factory.engineering.unifyapps.com"
owner: {"clientId":"eb66f7dc-f844-4e37-bba6-d9c86be572ae","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"zz-rules-test","id":"zz-rules-test"},{"kind":"page","name":"Hello","app":"zz-rules-test","appId":"zz-rules-test"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "edb77dce-a193-427a-8cbd-6ac27cbf1a50"
pageDesign: 2
createdAt: "2026-12-02T14:09:55.998Z"
runningAt: "2026-12-02T14:09:56.295Z"
runner: {"clientId":"eb66f7dc-f844-4e37-bba6-d9c86be572ae","email":"shailendra.singh@unifyapps.com","claudeSessionId":"zz-rules-test-1"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: zz-rules-test — small no-code test app on ai-factory.engineering.unifyapps.com

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-rules-test |  | done | 1 |
| t2 | page-layout | Hello | t1 | done | 1 |
| t3 | page-bind | Hello | t2 | done | 1 |
| t4 | page-review | Hello | t3 | done | 1 |

### t1 · Create the no-code app zz-rules-test

Body:
Create a new no-code app named zz-rules-test in this solution on the tenant.
This is a no-code app, not a code app: build it with the application-builder tools, do not use Code Builder and do not create a git repository.
Name it exactly zz-rules-test, with no other app and no second app of the same name.
Do not create any object, data source, connector or automation for this app.
Do not publish the app or any page: publishing is out of scope for this request.
Report the app's own id and the workspace/interface id the page tasks must use.

Proof: A tool read-back names the app zz-rules-test and its id, and shows the app holds zero pages yet.
Result IDs: {"entity":"zz-rules-test","interfaceId":"zz-rules-test"}
Read back: zz-rules-test: create_app returned created:true, appId "zz-rules-test", entity.id "zz-rules-test", entityType e_interface, properties.type "application", properties.name "zz-rules-test", manifest.type "WEB", version 1
Read back: zz-rules-test: get_app_overview returned ok:true, interfaceId "zz-rules-test", name "zz-rules-test", appType "WEB", mode "config", access "PRIVATE", baseDeviceVariant "desktop", components [only {id "e_global_zz-rules-test", name "global-page-of-zz-rules-test", kind "PAGE", global true}] — zero real pages, the only entry is the platform's own global page
Read back: zz-rules-test: get_page_paths returned ok:true, version 1, pages [only {pageId "e_global_zz-rules-test", slug "global-page-of-zz-rules-test", address null}] — the app holds zero pages yet
Note: handover: app id / interfaceId for the page tasks is zz-rules-test; page tool calls take host ai-factory.engineering.unifyapps.com (bare host) and interfaceId zz-rules-test; create_app took host https://ai-factory.engineering.unifyapps.com
Note: handover: the app is PRIVATE, WEB (config mode), desktop base, theme UNIFYAPPS_DEFAULT_THEME; only the platform global page e_global_zz-rules-test exists, so a new page is created with create_pages
Note: handover: builder URL base https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-rules-test/builder/page/&lt;pageId&gt;; preview base https://platform.engineering.unifyapps.com/p/0/interfaces/zz-rules-test/preview/page/&lt;pageId&gt; (this tenant's view host is platform.engineering.unifyapps.com)
Note: no object, data source, connector or automation was created; nothing was published or deployed
Note: the app look was not written: the spec's Contract says no app look for zz-rules-test, so the tenant default theme is kept
Note: speed: about 95 seconds, 5 tool calls (1 create_app, 1 get_app_overview, 1 get_page_paths, 1 knowledge read, 0 retries)

### t2 · Add the page Hello with heading, text line and button

Body:
In the app from task t1, create exactly one page named Hello.
Put a heading block on it whose text is exactly: Rules test
Put one line of plain text under the heading, short and neutral, for example: This is a rules test page.
Put one button block under the text line, labelled exactly: Say hi
The button needs no action, no data source and no automation behind it, this request asks for the label only.
Use only this one page in this app: do not add extra pages, blocks, navigation items or menus.
Do not publish the page: leave it unpublished.

Proof: A read-back of the page shows the page name Hello and its blocks: heading 'Rules test', one text line, button 'Say hi'.
Result IDs: {"entity":"e_6b10278889670720811b2916","app":"zz-rules-test","page":"e_6b10278889670720811b2916","block.heading":"b_mcsa6","block.text":"b_gPdTD","block.button":"b_3LlGS"}
Read back: Hello e_6b10278889670720811b2916: create_pages returned ok:true, created [{id "e_6b10278889670720811b2916", entityType "e_component", name "Hello"}], warning "'Hello' (e_6b10278889670720811b2916) is at /hello"
Read back: Hello e_6b10278889670720811b2916: get_page_outlines view tree returned ok:true, version 1, pageName "Hello", blockCount 6, root_id body content.blockIds [b_mcsa6 pageHeading Typography text "Rules test", b_gPdTD pageTextLine Typography text "This is a rules test page.", b_3LlGS sayHiButton Button text "Say hi", __PLACEHOLDER__]
Read back: Hello e_6b10278889670720811b2916: get_blocks returned ok:true, version 1, b_mcsa6 pageHeading component.content.value "Rules test", component.content.type "PLAIN_TEXT", appearance.variant "display-lg", appearance.weight "bold", appearance.color "text-primary", visibility {value:true}
Read back: Hello e_6b10278889670720811b2916: get_blocks returned ok:true, b_gPdTD pageTextLine component.content.value "This is a rules test page.", appearance.variant "para-md", appearance.weight "regular", appearance.color "text-secondary", visibility {value:true}
Read back: Hello e_6b10278889670720811b2916: get_blocks returned ok:true, b_3LlGS sayHiButton component.content.value "Say hi", component.content.type "default", appearance.variant "solid", appearance.color "brand", appearance.size "md", visibility {value:true}, events notSet (no action, as the task asks)
Note: speed: ~300s and 20 tenant calls for t2+t3 together
Note: handover: page Hello id e_6b10278889670720811b2916, app id / interfaceId zz-rules-test; page tool calls take host ai-factory.engineering.unifyapps.com (bare host)
Note: handover: block ids by role — block.heading b_mcsa6 (pageHeading, Typography "Rules test"), block.text b_gPdTD (pageTextLine, Typography "This is a rules test page."), block.button b_3LlGS (sayHiButton, Button "Say hi"); all three are direct children of root_id (the body), in that order
Note: handover: the page has no page variables, no page functions, no form and no data sources; the button carries no onClick and needs none
Note: handover: builder URL https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-rules-test/builder/page/e_6b10278889670720811b2916 ; preview URL https://platform.engineering.unifyapps.com/p/0/interfaces/zz-rules-test/preview/page/e_6b10278889670720811b2916 (this tenant's view host is platform.engineering.unifyapps.com)
Note: handover: the app look line is "none", so the tenant default theme is kept — no theme, app header or custom CSS was written; the page uses only theme tokens (text-primary, text-secondary, brand button)
Note: look: default tenant look, no App look line to apply; body Stack carries p-3xl padding and gap-xl between the three blocks
Note: design: shots at 1680 and 1440 were taken for this page (shots-t2/page-1680.png, shots-t2/page-1440.png) and show the heading, the text line and the button; the two-width design report is carried by t3, whose Proof asks for it
Note: layout task skips the best practice score because a bind task (t3) follows on this page; t3 read it — 97

### t3 · Bind the Hello page and leave it unpublished

Body:
Using the app from t1 and the page from t2, make the page Hello the app's page and settle its bindings.
This app has no objects and no automations, so the page must stay free of any data source, query, variable or event chain.
Confirm that the heading text 'Rules test', the text line and the button 'Say hi' are what the page actually renders.
Keep the page unpublished: do not publish the app or the page, and do not deploy anything.
Report the page's id, the app's id and the exact rendered heading and button labels.

Proof: A tool read-back of the opened page shows heading 'Rules test', the text line and button 'Say hi', with no data sources attached and the page unpublished.
Result IDs: {"entity":"e_6b10278889670720811b2916","app":"zz-rules-test","page":"e_6b10278889670720811b2916","block.heading":"b_mcsa6","block.text":"b_gPdTD","block.button":"b_3LlGS"}
Read back: Hello e_6b10278889670720811b2916: get_data_sources returned ok:true, pageId "e_6b10278889670720811b2916", dataSources [] — the page has no data source, query or variable, as the task requires
Read back: Hello e_6b10278889670720811b2916: get_app_overview returned ok:true, components [{id "e_6b10278889670720811b2916", name "Hello", kind "PAGE", blockCount 6, dataSourceCount 0}, {id "e_global_zz-rules-test", kind "PAGE", global true}], dataSourceCount 0, appVariables [], appFunctions []
Read back: Hello e_6b10278889670720811b2916: get_navigation returned ok:true, defaultPageId "e_6b10278889670720811b2916" — the Hello page is the app's default page; primary [] and secondary [] (no menu items, as the task asks)
Read back: Hello e_6b10278889670720811b2916: get_page_outlines view tree returned ok:true, version 1, root_id body content.blockIds [b_mcsa6 pageHeading text "Rules test", b_gPdTD pageTextLine text "This is a rules test page.", b_3LlGS sayHiButton text "Say hi"] — the rendered heading is "Rules test" and the rendered button label is "Say hi"
Read back: Hello e_6b10278889670720811b2916: get_blocks returned ok:true, b_3LlGS sayHiButton component.content.value "Say hi", component.content.type "default", events notSet — the button carries no action, data source or event chain
Read back: Hello e_6b10278889670720811b2916: list_interface_versions kind "published" returned versions [] — the app and the page are unpublished; kind "saved" returned version 3 as the newest saved version
Read back: Hello e_6b10278889670720811b2916: best practice 97 (155 of 157 checks), no fix round needed — first read 97, categories performance 98, usability 98, security 100, issues 100
Note: speed: ~300s and 20 tenant calls for t2+t3 together
Note: handover: page Hello id e_6b10278889670720811b2916, app id / interfaceId zz-rules-test; the page is the app's default page (get_navigation defaultPageId) and is unpublished (list_interface_versions kind published returned versions [])
Note: the page renders the heading "Rules test", the text line "This is a rules test page." and the button "Say hi"; the button was pressed in the preview and the page is one steady state with no signals, exactly as the job says
Note: best practice exception: CHECK_76 Remove or complete empty on-click interactions · sayHiButton · fix would change behaviour — the task body says the button needs no action, no data source and no automation behind it, so nothing is wired to its onClick
Note: best practice exception: CHECK_88 All pages should have a document title set. · Hello · score already 90 or more — the page is at 97 and the task asks only for the heading, the text line and the button; no page-title key is named by any sheet or tool read here
Note: no data source, so the loading/empty/error group is inactive and no loader, empty or error block was added
Note: the app's own navigation rail is the platform's (primary [] and secondary []); no hand-built menu, no extra page, block or navigation item was added
Note: nothing was published and nothing was deleted: no publish_app, no deploy, no delete_pages, no delete_data_sources, no delete_blocks

### t4 · Review the Hello page against the request

Body:
Review the app zz-rules-test and its page Hello as task t3 left them.
Check that the page shows the heading 'Rules test', one line of text under it, and a button labelled 'Say hi', and that nothing else was added.
Check that no object, automation, data source or publish was made for this app, and nothing was deleted.
Take your own two pictures of the page on this machine with the ua-browser command, as your own instructions say, and look at them.
Report one line per finding: what you checked, what you saw and whether it matches the request.

Proof: A review report with the two picture paths and a finding line per requested element, each saying match or no match.
Result IDs: {"entity":"e_6b10278889670720811b2916","app":"zz-rules-test","page":"e_6b10278889670720811b2916","block.heading":"b_mcsa6","block.text":"b_gPdTD","block.button":"b_3LlGS"}
Read back: Hello e_6b10278889670720811b2916: cache blocks b_mcsa6 -&gt; Typography pageHeading, content.value "Rules test", appearance weight bold variant display-lg, parent root_id
Read back: Hello e_6b10278889670720811b2916: cache blocks b_gPdTD -&gt; Typography pageTextLine, content.value "This is a rules test page.", appearance weight regular variant para-md, parent root_id
Read back: Hello e_6b10278889670720811b2916: cache blocks b_3LlGS -&gt; Button sayHiButton, content.value "Say hi", appearance color brand size md variant solid, parent root_id
Read back: Hello e_6b10278889670720811b2916: cache outline shows 6 of 6 blocks - root_id (Stack body), b_mcsa6, b_gPdTD, b_3LlGS, header_id (hidden), footer_id (hidden); no other content block
Read back: Hello e_6b10278889670720811b2916: cache ds = 0 data sources; cache deps = 0 edges; cache events = 0 events
Read back: zz-rules-test: cache app -&gt; 2 pages (global-page-of-zz-rules-test, Hello/hello), mode config, access PRIVATE, version 3, deployed.version null
Read back: zz-rules-test: get_navigation -&gt; version 3, defaultPageId e_6b10278889670720811b2916, primary [] secondary [] destinations {}
Read back: shots-review-t4/page-1680.png (1680px) and shots-review-t4/page-1440.png (1440px): the two ua-browser shots I took and read; page shows heading 'Rules test', text line 'This is a rules test page.', button labelled 'Say hi'
Unverified: Nothing deleted: a delete leaves no record to read, so I checked the live app, page and nav instead - zz-rules-test has only its 2 pages and Hello its 3 content blocks; the check that would settle a past delete is the tenant's audit/version history, which no read tool here exposes.
Note: Element check 1 - heading: b_mcsa6 Typography content.value "Rules test" at the top of the page; seen as the loudest line in both shots; MATCH.
Note: Element check 2 - text line: b_gPdTD Typography content.value "This is a rules test page." directly under the heading, one line; MATCH.
Note: Element check 3 - button: b_3LlGS Button content.value "Say hi", solid brand button under the text; MATCH.
Note: Nothing else on Hello: 3 visible blocks only; header_id and footer_id are the hidden platform chrome; MATCH (nothing extra added).
Note: No object: object search query zz-rules-test returned total 0; no object carries this app; MATCH.
Note: No automation: automation-code search_workflows nameContains zz-rules-test returned total 0; MATCH.
Note: No data source: cache ds on Hello returned 0 data sources; MATCH.
Note: Nothing published: list_interface_versions kind=published returned versions []; app cache deployed.version null; MATCH.
Note: shooting: two ua-browser shots, both outcome passed on https://platform.engineering.unifyapps.com/p/0/interfaces/zz-rules-test/preview/hello, 1680px and 1440px; 4.7s + 4.1s, 2 calls.
Note: console noise seen in both shots (not a page finding): 'Failed to load resource: the server responded with a status of 500' and 'UAFetchError: PLATFORM with id MQTT:PLATFORM:0 not found' on /api/mqtt/connectionDetails - platform preview MQTT channel, unrelated to the three requested elements.

