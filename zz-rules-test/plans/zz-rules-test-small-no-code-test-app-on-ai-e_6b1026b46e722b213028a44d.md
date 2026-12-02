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
## Plan

Goal: zz-rules-test — small no-code test app on ai-factory.engineering.unifyapps.com

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-rules-test |  | done | 1 |
| t2 | page-layout | Hello | t1 | running | 1 |
| t3 | page-bind | Hello | t2 | running | 1 |
| t4 | page-review | Hello | t3 | pending | 0 |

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

### t3 · Bind the Hello page and leave it unpublished

Body:
Using the app from t1 and the page from t2, make the page Hello the app's page and settle its bindings.
This app has no objects and no automations, so the page must stay free of any data source, query, variable or event chain.
Confirm that the heading text 'Rules test', the text line and the button 'Say hi' are what the page actually renders.
Keep the page unpublished: do not publish the app or the page, and do not deploy anything.
Report the page's id, the app's id and the exact rendered heading and button labels.

Proof: A tool read-back of the opened page shows heading 'Rules test', the text line and button 'Say hi', with no data sources attached and the page unpublished.

### t4 · Review the Hello page against the request

Body:
Review the app zz-rules-test and its page Hello as task t3 left them.
Check that the page shows the heading 'Rules test', one line of text under it, and a button labelled 'Say hi', and that nothing else was added.
Check that no object, automation, data source or publish was made for this app, and nothing was deleted.
Take your own two pictures of the page on this machine with the ua-browser command, as your own instructions say, and look at them.
Report one line per finding: what you checked, what you saw and whether it matches the request.

Proof: A review report with the two picture paths and a finding line per requested element, each saying match or no match.

