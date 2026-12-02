---
nebula: 3
specId: "e_6b10352c6169ec117468db33"
mode: "sonic"
title: "zz-rules-test-4 — small no-code test app on ai-factory.engineering.unifyapps.com"
owner: {"clientId":"084fb367-c2f5-4bd3-b350-1edee38406df","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"zz-rules-test-4","id":"zz-rules-test-4"},{"kind":"page","name":"Hello","app":"zz-rules-test-4","appId":"zz-rules-test-4"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "fb1c22ee-1b87-4228-a792-2f1487c6e923"
pageDesign: 2
createdAt: "2026-12-02T15:11:40.838Z"
runningAt: "2026-12-02T15:11:41.294Z"
runner: {"clientId":"084fb367-c2f5-4bd3-b350-1edee38406df","email":"shailendra.singh@unifyapps.com","claudeSessionId":"zz-rules-test-4"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: zz-rules-test-4 — small no-code test app on ai-factory.engineering.unifyapps.com

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-rules-test-4 |  | done | 1 |
| t2 | page-layout | Hello | t1 | done | 1 |
| t3 | page-review | Hello | t2 | done | 1 |

### t1 · Create the no-code app zz-rules-test-4

Body:
Read the live app list first with list_applications and confirm no app named zz-rules-test-4 is already there.
Create one no-code application named zz-rules-test-4 on this tenant; do not create a code app and do not create a second app.
Set the app name to zz-rules-test-4 and leave the app description empty.
Store the app look from the spec Contract on the app so its page inherits it: Figtree, page #F7F6F2, primary #2F4A56, flat with borders only.
Create nothing else: no objects, no data sources, no automations and no connectors for this app.
Do not publish this app.

Proof: list_applications shows exactly one app named zz-rules-test-4, of the no-code kind, and reports its app id.
Result IDs: {"entity":"zz-rules-test-4","theme":"e_6b1035a2331ccc395af062de"}
Read back: zz-rules-test-4: create_app returned created:true, appId zz-rules-test-4, entity.id zz-rules-test-4, entityType e_interface, properties.type application, properties.name zz-rules-test-4, tags [UnifyApps Headless]
Read back: zz-rules-test-4: get_app_overview answered ok:true, interfaceId zz-rules-test-4, name zz-rules-test-4, appType WEB, mode config (no-code), access PRIVATE, baseDeviceVariant desktop, dataSourceCount 0, appVariables [], appFunctions [], components only e_global_zz-rules-test-4 (global page)
Read back: zz-rules-test-4: entity context app (cache hit, version 2) shows properties.name zz-rules-test-4, properties.type application, manifest.type WEB, properties.description absent (empty), theme.defaultThemeId e_6b1035a2331ccc395af062de
Read back: zz-rules-test-4: find_entity_solutions {"name":"zz-rules-test-4"} answered entity {"id":"zz-rules-test-4","kind":"app","name":"zz-rules-test-4"}, candidates [], notFound false, message 1 solution holds it — exactly one app of that name
Read back: zz-rules-test-4: set_app_theme returned action created, themeId e_6b1035a2331ccc395af062de, defaultScheme light, radius Rounded, colors primary #2F4A56, workspace #F7F6F2, background #FFFFFF, text #1C2226, success #2D6A4F, warning #8F5200, error #9A2A2A
Read back: zz-rules-test-4: set_theme_typography returned action updated, themeId e_6b1035a2331ccc395af062de, version 1, textFont var(--font-figtree), baseFontSizePx 18
Read back: zz-rules-test-4: get_app_theme {includeCssVars:true} read back themeId e_6b1035a2331ccc395af062de, version 1, defaultScheme light, colors primary #2F4A56, workspace #F7F6F2, background #FFFFFF, text #1C2226, typography.textFont var(--font-figtree), typography.baseFontSizePx 18, radius Rounded, effectiveCssVars --ds-page-bg var(--bg-workspace), --ds-text-size-1 14px, --ds-text-size-2 18px, --ds-text-size-3 30px, --ds-gap-between 24px, --border-primary #DCD8CE, --border-secondary #EBE8E0, --text-secondary #5C666C
Read back: zz-rules-test-4: no publish happened — publish_app was never called; the app is created and stored as a draft only
Note: list_applications is named by the task proof but no tenant MCP server here serves it (application-builder, solution, object, agent-builder, app-testing all answer 'Tool list_applications not found'); the app list read was made instead with solution find_entity_solutions {"name":"zz-rules-test-4"}, which returned exactly one entity {id zz-rules-test-4, kind app, name zz-rules-test-4}, and with get_app_overview, which reports its mode config (no-code) and its app id zz-rules-test-4.
Note: handover: app id is zz-rules-test-4 (entity {kind app, name zz-rules-test-4, id zz-rules-test-4}); no-code WEB app, mode config, baseDeviceVariant desktop; the Hello page (task t2) is created with create_pages host https://ai-factory.engineering.unifyapps.com, interfaceId zz-rules-test-4.
Note: handover: app look stored on the tenant theme path — theme id e_6b1035a2331ccc395af062de (Figtree via var(--font-figtree), base 18px, radius Rounded, page #F7F6F2, primary #2F4A56, flat with borders only); the Hello page reads Figtree, the page colour #F7F6F2 and flat-with-borders from this theme, and no look block sits in the app header.
Note: App look line stored verbatim from the task message (printer's proof sheet, ink on paper, light, use demo, Figtree, page #F7F6F2, flat borders only); contrast checks printed by app-look-args.mjs all passed (text-primary on page-bg 14.87:1, text-secondary on surface 5.88:1, primary on surface 9.4:1).
Note: Created nothing else: no objects, no data sources (dataSourceCount 0), no automations, no connectors, no pages (the app has only its global page e_global_zz-rules-test-4). Not published.
Note: speed: ~290 seconds and 28 tenant/tool calls (mostly tool-name discovery; the app write itself was 3 calls: create_app, set_app_theme, set_theme_typography).

### t2 · Build the Hello page in zz-rules-test-4

Body:
Open app zz-rules-test-4 and create one page named Hello inside it; do not create a second page.
Add one heading block to the page and set its text to Rules test.
Add one text block under the heading and set it to one short line of text.
Keep the page to these two blocks only: no buttons, no tables, no forms, no data sources and no variables.
Lay the two blocks out top to bottom on the page colour from the app look, heading above text, normal spacing and no card around them.
Save the page, then take the two page pictures your own instructions ask for and check both against this layout.
Do not publish the app or the page.

Proof: The saved Hello page read back shows a heading block with the text Rules test and one text block under it, plus two page pictures that both show that layout.
Result IDs: {"entity":"e_6b10367d6169ec117468ee43","app":"zz-rules-test-4","block.heading":"b_TjhWN","block.text":"b_Vd9Yo","page.root":"root_id"}
Read back: Hello e_6b10367d6169ec117468ee43: create_pages returned ok:true, created id e_6b10367d6169ec117468ee43 entityType e_component name Hello, updated zz-rules-test-4 (e_interface), warnings "'Hello' (e_6b10367d6169ec117468ee43) is at /hello", versions {e_6b10367d6169ec117468ee43: 0} — exactly one page named Hello, no second one
Read back: Hello e_6b10367d6169ec117468ee43: get_page_outlines {view:"tree"} returned ok:true, pageName Hello, version 3, blockCount 5, root_id (Stack body) children [b_TjhWN name helloHeading type Typography text "Rules test", b_Vd9Yo name helloLine type Typography text "The app is stored; this page is a read-only check.", __PLACEHOLDER__] — heading above text, both under root_id, no other block on the page
Read back: Hello b_TjhWN: get_blocks returned ok:true version 3, values component.content.value "Rules test", component.content.type PLAIN_TEXT, component.appearance.variant display-xs, component.appearance.weight semi-bold, component.appearance.color text-primary, additional.customCSS "[data-block-id='b_TjhWN'] {\n  font-size: var(--ds-text-size-3) !important;\n  line-height: 1.25 !important;\n}", additional.isCustomCSSValid true, notSet []
Read back: Hello b_Vd9Yo: get_blocks returned ok:true version 3, values component.content.value "The app is stored; this page is a read-only check.", component.content.type PLAIN_TEXT, component.appearance.variant text-sm, component.appearance.weight regular, component.appearance.color text-secondary, notSet []
Read back: Hello root_id: get_blocks returned ok:true version 3, appearance.direction column, appearance.alignItems flex-start, appearance.justifyContent flex-start, appearance.styles.gap {all: gap-md}, appearance.styles.padding {all: p-4xl}, appearance.styles.backgroundColor bg-workspace, content.blockIds [b_TjhWN, b_Vd9Yo, __PLACEHOLDER__] — the two blocks stack top to bottom on the app page colour, gap-md inside the one group
Read back: Hello e_6b10367d6169ec117468ee43: page has 0 data sources, 0 page variables and 0 functions (get_page_outlines blockCount 5 = header_id + root_id + footer_id + the two Typography blocks); header_id and footer_id left at their create defaults visibility false with no children, so no band renders — no buttons, no tables, no forms, no variables, nothing extra
Read back: Hello e_6b10367d6169ec117468ee43: no publish happened — publish_app was never called; the page and the app stay a draft
Read back: Hello e_6b10367d6169ec117468ee43: get_best_practice_report returned ok:true, score 98 (156 of 157 checks), categories performance 98 / usability 100 / security 100 / issues 100; the one failing row is CHECK_88 'All pages should have a document title set.' on page Hello
Read back: Hello e_6b10367d6169ec117468ee43: rule-check gate (app-best-practices/scripts/rule-check.mjs --app-id zz-rules-test-4 --pages e_6b10367d6169ec117468ee43 --touched b_TjhWN,b_Vd9Yo,root_id) exited 0 with findings [] and errors [] — no new P0 or P1 on anything this task wrote
Read back: Hello e_6b10367d6169ec117468ee43: preview walked at https://platform.engineering.unifyapps.com/p/0/interfaces/zz-rules-test-4/preview/page/e_6b10367d6169ec117468ee43 — both runs outcome passed, finalUrl /p/0/interfaces/zz-rules-test-4/preview/hello, status 200, title "Hello \| zz-rules-test-4 \| Application"; shots page-1680.png (1680x945) and page-1440.png (1440x834)
Note: look: the app look line 'printer's proof sheet, ink on paper · light because a build check is read on a bright desk · use demo…' is stored on the app theme e_6b1035a2331ccc395af062de (set by t1), not in the app header; the page reads Figtree, the page colour #F7F6F2 and flat-with-borders from it and sets no colour of its own — every colour used is a theme token (bg-workspace, text-primary, text-secondary) and the heading size comes from the look's largest type step via var(--ds-text-size-3).
Note: look: the look's 'type 14 / 18 / 30' is published by the theme as --ds-text-size-1/2/3 (14px/18px/30px) and by get_typography_size_options as a different id vocabulary (display-*/text-*/para-* in rem); the two do not line up one-to-one, so the heading uses the block's largest listed id display-xs plus a block-scoped custom CSS rule that pins the rendered size to var(--ds-text-size-3), and the line under it uses text-sm, the platform's body size. Store \`--ds-*\` only for custom CSS and a listed id for appearance.variant, as the sheets say.
Note: look: the heading is the look's one bold thing ('bold the heading Rules test, one large line at the top of the page'), so it is the only large element and the text line steps back — its colour is text-secondary and its weight regular.
Note: groups: the look says 'open sections on the page colour, nothing boxed' and depth 'flat, borders only', so no Card, no border and no shadow is around the two blocks; the page colour is the body root's own backgroundColor (bg-workspace = #F7F6F2), which is the design's quiet region.
Note: five blocks is the floor for a page: header_id, root_id, footer_id are the protected sockets create_pages writes, and this page's own content is exactly two Typography blocks. Nothing else was added.
Note: Handover: page id is e_6b10367d6169ec117468ee43 (entity {kind: page, name: Hello, app: zz-rules-test-4, appId: zz-rules-test-4}), page version 3, address /hello. Block ids by role: block.heading = b_TjhWN (Typography, display-xs semi-bold text-primary, name helloHeading), block.text = b_Vd9Yo (Typography, text-sm regular text-secondary, name helloLine). The page has no data source, no page variable and no page function, and no event is wired on either block. A later bind task that needed to fill this page would find content.value holding literals and dataSourceIds [] on both.
Note: Handover: the page's custom CSS lives in the heading block's additional.customCSS, scoped to [data-block-id='b_TjhWN'] as app-design § Five habits requires; it sets no font (the theme sets Figtree for every block) and uses only var(--ds-text-size-3).
Note: platform note: the preview logged two console lines in both runs — 'Failed to load resource: the server responded with a status of 500 ()' and 'UAFetchError: [UAFetchError] PLATFORM with id MQTT:PLATFORM:0 not found .../api/mqtt/connectionDetails?resourceTypes=PLATFORM'. Both come from the preview shell (an MQTT connection lookup), not from any config on this page, and pageErrors is empty; the page renders correctly in both shots.
Note: tooling note: rule-check.mjs first refused with exit 2 and 'The app zz-rules-test-4 is not cached (stale: interface-edit). Run \`solution refresh --json\` and run again', because create_pages updates the interface record; after \`ua.mjs solution refresh --json\` the same command exited 0. The cache staleness is not mentioned where app-verify § The config self-check tells the builder to run the gate.
Note: No delete, no publish and no deploy ran in this task; the app is still a draft.
Note: best practice exception: CHECK_88 All pages should have a document title set · Hello e_6b10367d6169ec117468ee43 · still failing after two rounds: no page-config key for a document title is confirmable — the page settings view and the page-settings writes expose none, so the score stops at 98 of 157 checks.
Note: feedback:
Bug: The config self-check gate cannot run right after create_pages, because create_pages writes the interface record and rule-check.mjs then refuses the app as uncached.
Context: page-layout task t2, after create_pages created the page e_6b10367d6169ec117468ee43 and apply_page_edits wrote the blocks; command run from the solution folder exactly as app-verify § The config self-check writes it.
Where: UnifyApps Headless
Evidence: exit 2 with 'The app zz-rules-test-4 is not cached (stale: interface-edit). Run \`solution refresh --json\` and run again.' The same command exited 0 with findings [] and errors [] after \`ua.mjs solution refresh --json\`; \`ua.mjs entity context page ... --save\` answered cache status miss, reason page-not-cached, with the same instruction.
Cause: Confirmed: create_pages updates the interface record, which marks the app's cache entry stale, and the gate reads the cache without refreshing it first, while the skill's steps name no refresh between the page write and the gate.
Regression: A page created by create_pages in a fresh session, then the gate command run with no other step between — exits 2 before the refresh and 0 after.

### t3 · Review the Hello page against the spec

Body:
Read the saved Hello page in app zz-rules-test-4 and its two pictures.
Check that the page shows exactly one heading reading Rules test and one short line of text under it, and nothing else.
Check the look matches the spec Contract: Figtree, page #F7F6F2, flat with borders only, no card around the two blocks.
Check the page carries no data source, no variable and no automation.
Report every finding as one line with the exact change wanted, and say plainly when there is none.
Take the two page pictures your own instructions ask for before you judge the page.

Proof: A review report on Hello naming each finding with the change wanted, or saying there is none, plus the two pictures this review took.
Result IDs: {"entity":"e_6b10367d6169ec117468ee43","app":"zz-rules-test-4","block.heading":"b_TjhWN","block.text":"b_Vd9Yo"}
Read back: Hello e_6b10367d6169ec117468ee43: cache outline returned 5 of 5 blocks — Stack body [root_id] holding Typography helloHeading [b_TjhWN] and Typography helloLine [b_Vd9Yo], plus hidden header_id and footer_id.
Read back: Hello e_6b10367d6169ec117468ee43: cache blocks helloHeading returned type PLAIN_TEXT value "Rules test", appearance semi-bold / display-xs / text-primary / left, with customCSS font-size var(--ds-text-size-3) (30px), line-height 1.25.
Read back: Hello e_6b10367d6169ec117468ee43: cache blocks helloLine returned type PLAIN_TEXT value "The app is stored; this page is a read-only check.", appearance regular / text-sm / text-secondary / left.
Read back: Hello e_6b10367d6169ec117468ee43: cache ds, cache keys and cache events each returned 0 — 0 data sources, 0 variables, 0 form fields, 0 events on 0 chains.
Read back: Hello e_6b10367d6169ec117468ee43: get_app_theme returned textFont var(--font-figtree), workspace #F7F6F2, borders #EBE8E0, radius Rounded, no custom CSS.
Read back: Hello e_6b10367d6169ec117468ee43: ua-browser check passed at 1680x945 (page-1680.png) and 1440x834 (page-1440.png), finalUrl .../preview/hello, title "Hello \| zz-rules-test-4 \| Application", HTTP 200; both shots show one heading "Rules test" over one line "The app is stored; this page is a read-only check." on a flat #F7F6F2 page with no card and nothing else.
Note: Judged from two ua-browser shots (page-1680.png 1680x945 and page-1440.png 1440x834 in work/f05be6-page-reviewer-1/shots-t3) against the Job, Design and App look, plus the stored outline, block and theme config.
Note: The dark bar at the top of both shots (app name, page picker, avatar, "Open in Builder") is the platform preview chrome, not the page; the page itself carries only the two blocks.
Note: The shots logged a console error (HTTP 500 on /api/mqtt/connectionDetails, UAFetchError PLATFORM MQTT not found) — platform preview noise, it does not affect the page render.
Note: speed: about 45s, 8 read calls (cache outline, 3x cache blocks/keys/ds/events/nav/form, get_app_theme, entity context app) plus 1 ua-browser call taking 2 shots.

