---
nebula: 3
specId: "e_6b113e0e6169ec1174728af3"
mode: "sonic"
title: "zz-skills-test — a Team page in a no-code app"
owner: {"clientId":"f7e9c89f-3ba5-4edb-8206-9fa1afc9cb05","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"zz-skills-test","id":"zz-skills-test"},{"kind":"page","name":"Team","app":"zz-skills-test","appId":"zz-skills-test"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "8b0b6a16-bcd0-4c69-9172-12110dcb78ba"
pageDesign: 2
createdAt: "2026-12-03T10:01:50.450Z"
runningAt: "2026-12-03T10:01:50.858Z"
runner: {"clientId":"f7e9c89f-3ba5-4edb-8206-9fa1afc9cb05","email":"shailendra.singh@unifyapps.com","claudeSessionId":"zz-skills-test"}
---
## Plan

Goal: zz-skills-test — a Team page in a no-code app

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-skills-test |  | done | 1 |
| t2 | page-layout | Team | t1 | running | 1 |
| t3 | page-bind | Team | t2 | running | 1 |
| t4 | page-review | Team | t3 | pending | 0 |

### t1 · Create the zz-skills-test no-code app and store its look

Body:
Read: entity context app --name "zz-skills-test" --json; the app must not be on the tenant yet. If an app of that name already exists, stop and report it, because this plan creates a new one.
Done when: the tenant holds one no-code app named zz-skills-test with the id zz-skills-test, type web, and its own theme carries the App look this task was given: primary #2F6E63 / #3E8579 / #234F47, page #F7F6F3, surface #FFFFFF / #EFEDE7, text #1F2422 / #5E6560, borders #DCD9D2 / #EAE8E2, status #2F6E4F / #8A5A12 / #9B3B34, font Manrope, type 13 / 15 / 18 / 24 / 32, weights 400 / 600, radius 6px / 10px / 14px, gaps 8 inside / 24 between, flat with borders, one line icon set at 1.5px stroke in 16 and 20px.
Apply the write once: create the app with create_app, naming the id zz-skills-test, then store the look by the theme path (set_app_theme and set_theme_typography), or by the app header path when the tenant serves no theme write for this app, exactly as the App look line you were given reads. The look is written by this task and by no later task. Then read it back.
Read back: get_app_overview and get_app_theme with includeCssVars true for the app zz-skills-test, and quote the theme id and the colour values those reads answer.
Report ids (the app id), readBack, unverified, notes; put the App look line and the path you took in notes.

Proof: get_app_overview names the app zz-skills-test, and get_app_theme with includeCssVars reads back the stored look values, primary #2F6E63 among them.
Result IDs: {"entity":"zz-skills-test"}
Read back: zz-skills-test: entity context app --name "zz-skills-test" answered cache miss / interface-not-cached before the write, so no app of that name was on the tenant.
Read back: zz-skills-test: create_app returned created true, appId "zz-skills-test", entity.id "zz-skills-test", properties.type "application", properties.manifest.type "WEB", name "zz-skills-test", version 1.
Read back: zz-skills-test: get_app_overview returned ok true, interfaceId "zz-skills-test", name "zz-skills-test", appType "WEB", mode "config", access "PRIVATE", baseDeviceVariant "desktop".
Read back: zz-skills-test: set_app_theme returned action "created", themeId "e_6b113e806169ec1174729196", defaultScheme "light", colors {"primary":"#2F6E63","secondary":"#2F6E63","gray":"#5E6560","text":"#1F2422","background":"#FFFFFF","workspace":"#F7F6F3","navigation":"#FFFFFF","success":"#2F6E4F","warning":"#8A5A12","error":"#9B3B34"}, radius "Rounded".
Read back: zz-skills-test: set_theme_typography returned action "updated", themeId "e_6b113e806169ec1174729196", version 1, typography.textFont "var(--font-manrope)", baseFontSizePx 15.
Read back: zz-skills-test: get_app_theme includeCssVars true answered themeId "e_6b113e806169ec1174729196", version 1, standard false, name "zz-skills-test theme", ownedByApp true, nativeApp false, defaultScheme "light", colors.primary "#2F6E63", colors.secondary "#2F6E63", colors.gray "#5E6560", colors.text "#1F2422", colors.background "#FFFFFF", colors.workspace "#F7F6F3", colors.success "#2F6E4F", colors.warning "#8A5A12", colors.error "#9B3B34", typography.textFont "var(--font-manrope)", typography.baseFontSizePx 15, radius "Rounded".
Read back: zz-skills-test: get_app_theme effectiveCssVars.light carried the look's raw tokens: --palette-brand-600 "#2F6E63", --palette-brand-500 "#3E8579", --palette-brand-800 "#234F47", --bg-workspace "#F7F6F3", --bg-primary "#FFFFFF", --bg-secondary "#EFEDE7", --bg-tertiary/--border-secondary "#EAE8E2", --border-primary "#DCD9D2", --text-primary "#1F2422", --text-secondary "#5E6560", --ds-gap-inside "8px", --ds-gap-between "24px", --ds-text-size-1 "13px" through --ds-text-size-5 "30px", --ds-weight-regular "400", --ds-weight-strong "600", --ds-radius-small "var(--radius-sm)", --ds-radius-medium "var(--radius-md)", --ds-radius-large "var(--radius-xl)", --ds-shadow-1..3.
Read back: zz-skills-test: security rule 1 landed — get_app_overview answered access "PRIVATE"; no visibility, permission or object filter was widened by this task.
Unverified: Security: the app's own sign-in and permission groups are the platform defaults and this task set none — needs the person or a tenant admin to decide who may open zz-skills-test once a page exists (get_app_overview shows access PRIVATE and no permission group edit was asked for or made).
Unverified: The look line's 6px/10px/14px radius renders through the theme's nearest preset (RADIUS_PRESETS): --ds-radius-small is 0.375rem (6px), --ds-radius-medium and --ds-radius-large are both 0.5rem (8px), i.e. the look's 10px/14px are not honoured exactly. This is the platform's radius preset behaviour, not a stored-config fault.
Unverified: Only the light scheme is stored (defaultScheme "light"); the look's light-only state matches app-look.md's own "Light only" limit, so nothing was written for dark.
Note: App look line, copied from the batch file and stored exactly as given: app look · zz-skills-test: a team roster's own world, kraft tags on a workshop pegboard · light because the team checks it at a desk in daylight · use daily because the team looks at it most mornings to see who is free · primary #2F6E63 / #3E8579 / #234F47 · page #F7F6F3 · surface #FFFFFF / #EFEDE7 · text #1F2422 / #5E6560 · borders #DCD9D2 / #EAE8E2 · status #2F6E4F / #8A5A12 / #9B3B34 · font Manrope (calm, exact, warm) · type 13 / 15 / 18 / 24 / 30 · weights 400 / 600 · radius 6px / 10px / 14px · compact · gaps 8 inside / 24 between · groups open sections on the page colour, ruled by hairline borders · depth flat, borders only · icons one line set, 1.5px stroke, 16 and 20px · bold the status tag as the only colour in each row, one tag per person · motion none because it is a daily tool · brand none named · not white cards with a blue button on each because that fits any admin app · leads the roster and each person's status; steps back the help text and the row button
Note: Path taken: the theme path. set_app_theme and set_theme_typography were both served for this app, so the look became the app's own theme (ownedByApp true) and no look block was written to the app header. The script wrote no header-args.json (a new app has nothing to read), so update_app_settings was not called.
Note: Arguments were written from a file, never typed on a command line: look.txt in the work folder, then node "$R/skills/app-craft/scripts/app-look-args.mjs" theme --look-file look.txt --app-id zz-skills-test --out-dir &lt;work folder&gt;, which wrote theme-args.json and typography-args.json. The script printed these contrast numbers: text-primary on surface 15.75:1, text-primary on page-bg 14.57:1, text-secondary on surface 5.99:1, primary on surface 5.95:1, #ffffff on primary 5.95:1, success on surface 6.06:1, warning on surface 5.91:1, error on surface 6.84:1 (all above their 4.5:1 / 3:1 needs).
Note: handover: the app zz-skills-test (id zz-skills-test) owns the theme e_6b113e806169ec1174729196; its --ds-* names (--ds-primary var(--palette-brand-600) = #2F6E63, --ds-page-bg var(--bg-workspace) = #F7F6F3, --ds-gap-inside 8px, --ds-gap-between 24px, --ds-radius-small/medium/large, --ds-text-size-1..5 13/15/18/24/30px) are the only colours, gaps, radii and sizes a later page may use. The app is PRIVATE, WEB, mode config, baseDeviceVariant desktop, and it has no pages yet.
Note: handover: create_app needs manifest type WEB (uppercase); the lowercase "web" the task body used is refused with 'web is not an application type; use one of WEB, MOBILE, COPILOT, DISPLAY'. The stored manifest.type is WEB, which is the no-code config app the plan asked for.
Note: Speed: about 210 seconds and 14 tool calls from claim to read-back (1 claim, 1 context read, 4 knowledge reads, 1 dry run refused, 1 create, 3 theme/typography writes, 2 read-backs). One write needed two tries: set_app_theme was first sent with appId on the call and again inside theme-args.json and was refused ('appId is both on the call and in .../theme-args.json. Keep one.'); sending it with argsFile alone, as app-theme/SKILL.md instructs, succeeded.

### t2 · Lay out the Team page

Body:
Read: entity context page --name "Team" --app-id zz-skills-test --json, and read the app's blocks and pages as they stand. The app was created by the task you wait on, so no Team page exists yet.
Done when: the app zz-skills-test holds one page named Team at the address /team, and that page is the app's default page. The page carries, in page order: a heading that reads Team; one line of help text under it saying who is on the team, what they do and whether they are free; then one ruled roster region holding five rows, each row with the person's name, the role beneath it, a status tag and an icon button at the end of the row; and the three quiet states the job names, an empty line reading that the team has nobody to show, skeleton rows for loading, and a line with a Retry for a failed read, in place of the roster.
Apply the write once: create the page and its blocks in the app's own tools, with block names that are camelCase identifiers such as teamHeading, teamRoster, teamStatusTag and teamRowAction, and set the address /team and the default page with the app's navigation edit. The colours, sizes, gaps and radius come from the app look you were given; this page adds no colour of its own.
Read back: get_page_paths and get_page_outlines for the Team page, and get_navigation for defaultPageId, and quote the address, the block names and the default page id they answer.
Report ids (the page id and each block id), readBack, unverified, notes.

Proof: get_page_paths shows the Team page at /team and get_navigation names it as defaultPageId; get_page_outlines lists the heading, the help line, the roster with its five rows, the status tags, the row buttons and the empty, loading and failed states by block name.

### t3 · Bind the Team page's five sample rows and its toast

Body:
Read: entity context page --name "Team" --app-id zz-skills-test --json, and read the page's blocks and data sources as they stand. The layout task you wait on made the page and its blocks; nothing is bound to data yet.
Done when: the Team page shows its five sample rows from inside the page and needs no object: Ada Lovelace, Process Analyst, available; Grace Hopper, Systems Lead, busy; Alan Turing, Data Scientist, away; Katherine Johnson, Delivery Manager, available; Linus Torvalds, Platform Engineer, busy. Each row shows the name, the role and the status tag as the plain words available, busy and away, with available reading as success, busy as warning and away as the quiet state. The icon button on each row shows a toast whose message is that row's person name, and the toast is raised by the row button's own click action, not by the page.
Apply the write once: hold the five rows in the page itself, as a page variable or a page-level static data source that the roster reads, and bind the roster's item fields to the row's name, role and status blocks; then add the row button's click action that raises the toast with that row's name. The empty, loading and failed states stay wired to that same source, so the roster shows the empty line when the rows are gone.
Read back: get_data_sources, get_page_outlines and get_blocks for the Team page, and quote the source that holds the five rows, the row field bindings and the toast action on the row button.
Report ids (the source id, the page id and the button block id), readBack, unverified, notes.

Proof: get_data_sources names the page-level source holding the five rows, and get_blocks on the page shows the roster reading that source, the name, role and status bindings on each row, and the toast action on the row's icon button.

### t4 · Review the Team page against its job

Body:
Take the two pictures of the Team page as you were told to, on the tenant's own preview address for the page, and judge them against the page's job.
As the person the page is for, ask: does the page open on a heading that reads Team with one line of help text under it; can you see five people, each row with a name, a role and a status tag; can you tell at a glance who is available, who is busy and who is away; is there an icon button on each row that reads as something you press to hear that person's name; and would a toast with the person's name be the thing you expect from that press.
Judge the empty, loading and failed states from the page's reads, and say whether each has a place on the page.
Judge the look: one accent, the status tags the only colour in a row, no card inside a card, no emoji standing in for an icon, and the help text quiet under the heading.
Write the verdict as the person's answer with the two picture paths, and where a region fails, name the region and the one change that would fix it.

Proof: the review file names both picture paths, the verdict on each part of the job, and any region it found wanting with the one change wanted.

