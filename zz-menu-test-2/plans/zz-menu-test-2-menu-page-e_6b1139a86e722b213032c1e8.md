---
nebula: 3
specId: "e_6b1139a8896707208125e450"
mode: "sonic"
title: "zz-menu-test-2 — Menu page"
owner: {"clientId":"fc840940-4628-4b47-b055-51068ea0c5a5","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"zz-menu-test-2","id":"zz-menu-test-2"},{"kind":"page","name":"Menu","app":"zz-menu-test-2","appId":"zz-menu-test-2"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "f391691e-15c5-48e2-a3ae-128c45d0ed90"
pageDesign: 2
createdAt: "2026-12-03T09:43:04.315Z"
runningAt: "2026-12-03T09:43:04.744Z"
runner: {"clientId":"fc840940-4628-4b47-b055-51068ea0c5a5","email":"shailendra.singh@unifyapps.com","claudeSessionId":"zz-menu-test-2"}
---
## Plan

Goal: zz-menu-test-2 — Menu page

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | zz-menu-test-2 |  | done | 1 |
| t2 | page-layout | Menu | t1 | running | 1 |
| t3 | page-review | Menu | t2 | pending | 0 |

### t1 · Create the no-code app zz-menu-test-2 and store its look

Body:
Done when the tenant ai-factory.engineering.unifyapps.com holds one no-code app whose name is zz-menu-test-2, whose sub-domain id is zz-menu-test-2, and whose visibility is PRIVATE.
Store the app look the spec's Contract gives for zz-menu-test-2, exactly the values on that line: primary #6B4226 / #8A5A38 / #4A2C18, page #FAF7F2, surface #FFFFFF / #F3EEE7, text #2B1D14 / #6B5A4C, borders #E0D8CD / #EDE7DE, status #2F6B4F / #8A5510 / #9C3131, font Manrope, type 12 / 14 / 18 / 30, weights 400 / 600, radius 4px / 8px / 12px, compact, gaps 8 inside / 24 between.
Create no page, no object, no automation and no data source in this task: it makes the app record and its look only.
Read back the app overview after the write and quote the app's name, its id and that the look is stored on it.
Report the app id in ids.entity, the read-back line in readBack, and any part of the look that could not be stored in unverified.

Proof: The app overview for zz-menu-test-2 answers with the app's name and its id, and the look read back from the app matches the values the spec gives.
Result IDs: {"entity":"zz-menu-test-2","app":"zz-menu-test-2","theme":"e_6b1139fe896707208125e637"}
Read back: zz-menu-test-2: get_app_overview answered ok:true — name "zz-menu-test-2", interfaceId "zz-menu-test-2", appType WEB, mode "config", access "PRIVATE", baseDeviceVariant "desktop", dataSourceCount 0, components only the platform's own e_global_zz-menu-test-2 global page (no page of this task)
Read back: zz-menu-test-2: get_app_theme {includeCssVars:true} answered ownedByApp true, themeId e_6b1139fe896707208125e637, version 1, defaultScheme "light", radius "Rounded", colors primary #6B4226 · secondary #6B4226 · gray #6B5A4C · text #2B1D14 · background #FFFFFF · workspace #FAF7F2 · navigation #FFFFFF · success #2F6B4F · warning #8A5510 · error #9C3131
Read back: zz-menu-test-2: get_app_theme typography textFont "var(--font-manrope)", codeFont JetBrains Mono, baseFontSizePx 14
Read back: zz-menu-test-2: get_app_theme effectiveCssVars carry the look's remaining values — --ds-text-size-1 12px, --ds-text-size-2 14px, --ds-text-size-3 18px, --ds-text-size-4 30px, --ds-weight-regular 400, --ds-weight-strong 600, --ds-gap-inside 8px, --ds-gap-between 24px, --ds-surface var(--bg-primary), --ds-surface-alt var(--bg-secondary), --ds-border var(--border-primary), --ds-border-light var(--border-secondary), --ds-primary var(--palette-brand-600), --ds-primary-dark var(--palette-brand-800), --ds-primary-light var(--palette-brand-500), --ds-success var(--palette-success-600), --ds-warning var(--palette-warning-600), --ds-error var(--palette-error-600), --ds-page-bg var(--bg-workspace), --ds-font-text/--ds-font-display var(--font-manrope), --ds-shadow-1..3
Read back: zz-menu-test-2: get_app_theme effectiveCssVars raw role colours — --bg-secondary #F3EEE7, --bg-tertiary #EDE7DE, --bg-quaternary #E0D8CD, --border-primary #E0D8CD, --border-secondary #EDE7DE, --border-tertiary #EDE7DE, --text-primary #2B1D14, --text-secondary #6B5A4C, --palette-brand-500 #8A5A38, --palette-brand-600 #6B4226, --palette-brand-800 #4A2C18, --palette-brand-900 color-mix(in srgb,#4A2C18 80%,#000), --palette-brand-950 color-mix(in srgb,#4A2C18 60%,#000), --palette-success-500 #2F6B4F, --palette-warning-500 #8A5510, --palette-error-500 #9C3131
Unverified: radius: the look's 4px / 8px / 12px is stored as the nearest of the theme's four radius presets — set_app_theme answered radius "Rounded" and effectiveCssVars give --radius-sm 0.375rem (6px), --radius-md/--radius-lg/--radius-xl 0.5rem (8px), so --ds-radius-small/medium/large read 6px / 8px / 8px, not 4 / 8 / 12 (a documented limit of the theme path in app-craft app-look.md § What it does not cover yet); the one check that would settle a different value is a tenant that serves a custom radius outside the four presets
Note: created with create_app {host, name "zz-menu-test-2", type "WEB", id "zz-menu-test-2", baseDeviceVariant "desktop"}; a dryRun first answered appId zz-menu-test-2 and no name clash, and get_app_overview had answered HTTP 500 'e_interface with id zz-menu-test-2 not found' before the create, so the app did not exist
Note: look path: theme (the tenant serves set_app_theme / set_theme_typography). The App look line was written to look.txt and turned into arguments by skills/app-craft/scripts/app-look-args.mjs theme; set_app_theme stored 10 colour seeds + 16 role colours + 30 --ds-* raw tokens, set_theme_typography stored Manrope at 14px base. No header-args.json was written (new app, nothing to remove), so the app header holds no look block
Note: App look line stored as given: app look · zz-menu-test-2: espresso and crema, the shop's own warm bean browns · light · use daily · primary #6B4226 / #8A5A38 / #4A2C18 · page #FAF7F2 · surface #FFFFFF / #F3EEE7 · text #2B1D14 / #6B5A4C · borders #E0D8CD / #EDE7DE · status #2F6B4F / #8A5510 / #9C3131 · font Manrope · type 12 / 14 / 18 / 30 · weights 400 / 600 · radius 4px / 8px / 12px · compact · gaps 8 inside / 24 between
Note: contrast numbers the script printed and the theme now renders: text-primary on surface 16.3:1, text-primary on page 15.25:1, text-secondary on surface 6.58:1, primary on surface 8.63:1, #ffffff on primary 8.63:1, success 6.29:1, warning 6.2:1, error 7.25:1 — all above 4.5:1
Note: the look's non-token directions (groups open sections on the page colour, drinks as ruled rows, depth flat borders only, icons one line set 1.5px stroke at 16 and 20px, the bold cart bar, motion none, brand none named, leads category tabs and drinks list) are directions pages follow, not theme keys: nothing to store for them on the app record, and the app task creates no page to apply them to
Note: no page, no object, no automation, no data source and no data source was created or read for this task (get_app_overview dataSourceCount 0, appVariables [], appFunctions []); the only component on the app is the platform's own e_global_zz-menu-test-2 global page
Note: builder URL: https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-menu-test-2/overview
Note: handover: app zz-menu-test-2 exists (interfaceId "zz-menu-test-2", appType WEB, mode config, access PRIVATE) and its look is stored on the owned theme e_6b1139fe896707208125e637 — page tasks read it with get_app_theme {appId: "zz-menu-test-2"} and use its tokens, never hex
Note: speed: about 6 minutes, 22 shell/tenant calls (2 of them refusals fixed in place: get_app_overview before the app existed, and set_app_theme sent appId both on the call and in theme-args.json)

### t2 · Build the Menu page of zz-menu-test-2

Body:
Done when the app zz-menu-test-2 holds one page named Menu at the address /menu, built to the design line the spec carries for the Menu page, and it is the app's only page and its default page.
The page holds three regions in this order. First a row of category tabs reading Hot Coffee, Iced Coffee and Tea and Other; pressing a tab changes which drinks are listed below and leaves the cart as it is. Second the drinks list of the chosen tab: each drink is a ruled row under its category showing the drink's name, its price in AED with two decimals, and a short description, with a quantity stepper on the row and an Add button on the row; the stepper starts at 1 and never goes below 1 or above 99. Third a bar fixed at the bottom of the page showing the number of items in the cart and the total of the cart, which reads 0 items and AED 0.00 while the cart is empty.
Hold the whole menu as sample data inside the page: about twelve clearly fictional drinks spread over the three categories, each with a name, a price and a short description. The page reads no object and writes no object, and pressing Add changes only what is held on the page.
Give the page its three states: a loading state while the menu is being shown, the text "No drinks in this category yet." inside the list when the chosen tab holds no drink, and the text "Couldn't load the menu." with a Retry control when the sample menu cannot be shown.
Apply the app look of zz-menu-test-2 to the page, and use the sizes, gaps, radius and grouping that look names; the cart bar is the one dark band on the page and the rest of the page stays quiet.
Read the page back and quote its address, its page id, the tab labels, and that the cart bar shows an item count and a total.
Report the page id in ids.entity, the read-back line in readBack, and note in handover the exact page id and the app id the next task needs.

Proof: Reading the Menu page back answers with the page id, the address /menu, the three tab labels Hot Coffee, Iced Coffee and Tea and Other, drink rows that carry a name, a price and a description, a quantity stepper and an Add button on each row, and a cart bar reading an item count and a total.

### t3 · Review the Menu page of zz-menu-test-2

Body:
Judge the built Menu page of zz-menu-test-2 against its job line, as the counter team member who opens it at the till and as a walk-in customer who opens it on a phone.
The job is: what drinks are there and what this round costs, and what is already in the cart; the main action is adding a drink to the cart; the states are loading, nothing in this category, and could not load.
Check that the category tabs read Hot Coffee, Iced Coffee and Tea and Other and switch which drinks are listed, that each drink row shows the drink's name, its price and a short description, that each row carries a quantity stepper and an Add button, and that the bar at the bottom of the page shows the number of items in the cart and the total.
Check that the page reads the app look of zz-menu-test-2 and that the cart bar is the page's strongest band while the rest of the page stays quiet, and check the three states are reachable and readable.
Take two pictures of the page and judge them; name each fault you find as one line with the region it is in and the change you would make, and name anything you could not judge.

Proof: The review answers with a verdict on the Menu page, two pictures of it, and one line per fault naming its region and the change wanted, or a line saying no fault was found.

