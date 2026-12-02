---
nebula: 3
specId: "e_6b1030e86e722b21302910da"
mode: "sonic"
title: "zz-menu-test — a small coffee-shop ordering app with one Menu page"
owner: {"clientId":"5af1c441-1ef9-45c3-8cae-18ee4409ce1c","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"zz-menu-test","id":"zz-menu-test"},{"kind":"page","name":"Menu","app":"zz-menu-test","appId":"zz-menu-test"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "666acfde-660d-472d-8799-f0694228243a"
pageDesign: 2
createdAt: "2026-12-02T14:53:28.377Z"
runningAt: "2026-12-02T14:53:28.740Z"
runner: {"clientId":"5af1c441-1ef9-45c3-8cae-18ee4409ce1c","email":"shailendra.singh@unifyapps.com","claudeSessionId":"zzmenu1"}
---
## Plan

Goal: zz-menu-test — a small coffee-shop ordering app with one Menu page

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-menu-test |  | done | 1 |
| t2 | page-layout | Menu | t1 | running | 1 |
| t3 | page-bind | Menu | t2 | running | 1 |
| t4 | page-review | Menu | t3 | pending | 0 |

### t1 · Create the zz-menu-test no-code app and store its look

Body:
Read: entity context app --name "zz-menu-test" --json; if an app of that id already exists on the tenant, stop and report instead of creating a second one.
Done when: the app zz-menu-test exists with the id zz-menu-test, is a no-code app edited page by page in the application builder, and stores the app look line the plan hands it (warm cafe direction, Nunito font, primary #6F4E37, page #FAF6F1, surface #FFFFFF / #F3EDE6, borders, compact, gaps 8 inside / 24 between).
Apply the write once: create the app with the application builder and set the look on the app, on the confirmed host and interfaceId. Create no page here.
Create no object, no record, no automation, no connector, no data source and no other tenant entity.
Do not publish the app and do not deploy anything.
Read back: get_app_overview answering the app id zz-menu-test with its name and version.
Report ids, readBack, unverified, notes.

Proof: get_app_overview read-back naming the app id zz-menu-test, its name and version, and the stored app look. No publish.
Result IDs: {"entity":"zz-menu-test","app":"zz-menu-test","theme":"e_6b10312b6e722b2130291373"}
Read back: zz-menu-test: get_app_overview returned ok:true, interfaceId "zz-menu-test", name "zz-menu-test", appType "WEB", mode "config" (no-code, edited page by page in the application builder), baseDeviceVariant "desktop", access "PRIVATE", version 2, components only the app's own global page e_global_zz-menu-test, pageCount 0 — no page created.
Read back: zz-menu-test: get_app_settings returned appId "zz-menu-test", version 2, panel general name "zz-menu-test", id "zz-menu-test".
Read back: zz-menu-test: get_app_theme {appId: zz-menu-test, includeCssVars: true} returned themeId "e_6b10312b6e722b2130291373", name "zz-menu-test theme", ownedByApp true, defaultScheme "light", radius "Rounded", colors primary #6F4E37, secondary #6F4E37, gray #6E5F53, text #2B211A, background #FFFFFF, workspace #FAF6F1, navigation #FFFFFF, success #2E7D4F, warning #8A5A12, error #C0392B; typography textFont "var(--font-nunito)", baseFontSizePx 14.
Read back: zz-menu-test: theme effectiveCssVars show the look's raw tokens stored — --ds-page-bg var(--bg-workspace), --ds-gap-between 24px, --ds-gap-inside, --ds-radius-medium var(--radius-md), --ds-text-size-1 12px … --ds-text-size-5 48px, --ds-weight-regular 400, --bg-secondary #F3EDE6, --bg-tertiary #EFE8E0, --border-primary #E3D9CE, --border-secondary #EFE8E0, --text-secondary #6E5F53.
Note: App look stored on the theme path: set_app_theme created theme e_6b10312b6e722b2130291373 (version 0) and set_theme_typography set textFont var(--font-nunito) (version 1); get_app_theme read it back with ownedByApp true.
Note: App look line (verbatim from the task): app look · zz-menu-test: warm cafe, calm and quiet · light because a customer reads it standing at a counter in daylight · use demo because the sample drinks are only for a quick look · primary #6F4E37 / #8A6A50 / #46301F · page #FAF6F1 · surface #FFFFFF / #F3EDE6 · text #2B211A / #6E5F53 · borders #E3D9CE / #EFE8E0 · status #2E7D4F / #8A5A12 / #C0392B · font Nunito (friendly rounded) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 4px / 8px / 12px · compact · gaps 8 inside / 24 between · groups each drink on one bordered row, tabs in one row · depth borders · icons Lucide outline · bold the cart bar total · motion none because a menu should not move while ordering · brand none named · not a dark nightclub menu because dark is the default for coffee apps and hides the prices · leads the drink names, then the cart bar
Note: Contrast numbers printed by app-look-args.mjs when the theme args were built: text-primary on surface 15.73:1, text-primary on page-bg 14.62:1, text-secondary on surface 6.13:1, primary on surface 7.44:1, #ffffff on primary 7.44:1, success on surface 5.05:1, warning on surface 5.91:1, error on surface 5.44:1 — all above their minimums.
Note: Builder URL: https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-menu-test/builder
Note: handover: app zz-menu-test exists as a no-code WEB app (appType WEB, mode config), app id zz-menu-test; its look is the app-owned theme e_6b10312b6e722b2130291373 (font var(--font-nunito)) — page builders apply it and choose no colour of their own.
Note: No page, object, record, automation, connector, data source or other tenant entity was created; nothing published, nothing deployed, nothing deleted.
Note: speed: about 3 minutes, 8 tool calls (get_app_overview miss, create_app, app-look-args script, set_app_theme, set_theme_typography, get_app_theme, get_app_settings, get_app_overview).

### t2 · Build the Menu page layout in app zz-menu-test

Body:
Read: entity context page --name "Menu" --app-id zz-menu-test --json; the Menu page must not exist yet, and if a page named Menu is already there, stop and report instead of making a second one.
Done when: the Menu page of app zz-menu-test shows the three regions of its design block top to bottom: the Drinks region with one row per drink carrying the drink name, its price and a short description, a quantity stepper and an Add button; the Categories region with one tab per category, the selected tab showing that category's drinks; and the Cart bar region fixed at the bottom showing the item count and the total, with the empty-cart state.
Apply the write once: create the page named Menu and lay out those three regions with the application builder page tools, on the confirmed host and interfaceId, following the app look the app stores (compact, gaps 8 inside / 24 between, radius 4px / 8px / 12px, text sizes 12 / 14 / 18 / 30 / 48, weights 400 / 600, depth borders, Lucide outline icons, the cart bar total as the bold thing).
Hold the sample drinks, their categories and their prices as page data inside the page; create no object, no record, no data source, no connector and no automation.
Do not publish the page or the app and do not deploy anything.
Read back: get_page_outlines for the Menu page naming the three regions, and two page pictures taken with ua-browser.
Report ids, readBack, unverified, notes.

Proof: get_page_outlines read-back naming the Drinks, Categories and Cart bar regions of the Menu page, plus two page pictures from ua-browser showing the category tabs, the drink rows with name, price, description, quantity stepper and Add button, and the cart bar at the bottom.

### t3 · Wire the Menu page sample data and cart interactions

Body:
Read: get_blocks for the Menu page of app zz-menu-test, live, and the page variables it already holds.
Done when: the Menu page keeps its sample drinks, their categories and their prices inside the page itself, with no data source; the category tabs switch which drinks the Drinks region lists; the quantity stepper on a drink changes that drink's chosen quantity; the Add button adds that many of that drink to the cart; and the Cart bar at the bottom shows the cart's item count and total price, updating on every Add and on every quantity change, with the empty-cart state before the first Add.
Apply the write once with the application builder page tools, on the confirmed host and interfaceId, using page variables and page event actions inside the page.
Create no object, no record, no data source, no connector and no automation, and call no automation from the page.
Do not publish the page or the app and do not deploy anything.
Read back: get_blocks listing the page variables and the Add action on each drink row, and two page pictures taken with ua-browser after a tab switch, a quantity change and an Add.
Report ids, readBack, unverified, notes.

Proof: get_blocks read-back naming the in-page sample drink data, the stepper and Add actions, and the cart count and total; plus two page pictures from ua-browser showing a tab switch changing the drink list and the cart bar count and total after an Add.

### t4 · Review the Menu page of app zz-menu-test

Body:
Read the Menu page of app zz-menu-test live: its blocks, its page variables, its page outline and its best practice report.
Done when: each requested part is checked and named with its result: the category tabs, the drink rows with name, price and short description, the quantity stepper and Add button on each drink, and the cart bar at the bottom showing item count and total; that the cart bar count and total change after Add; that the drinks are sample data held inside the page only, with no object, record, data source, connector or automation created; and that the app and the page are not published.
Take two page pictures with ua-browser as your instructions say.
Report every finding with the one change you want, or report that the page is clean; a finding a config change cannot cure goes in the report as open, not as a fix.
Write no tenant change: this task only reads.
Report ids, readBack, unverified, notes.

Proof: Two page pictures from ua-browser and a findings list that names each requested part of the Menu page and its result.

