---
nebula: 3
specId: "e_6b0fda8b466277122d96bf43"
mode: "sonic"
title: "Orbit Pizza Delivery — a pizza delivery app on orbit.uat.unifyapps.com"
owner: {"clientId":"0925fa7d-0407-401f-8952-b8029bfddd3d","email":"shailendra.singh@unifyapps.com","userId":40561}
askBeforeDeploy: true
releaseYes: [{"action":"publish","kind":"app","name":"Orbit Pizza Delivery"}]
touches: [{"kind":"object","name":"Pizza Menu Item"},{"kind":"object","name":"Pizza Customer"},{"kind":"object","name":"Pizza Order"},{"kind":"app","name":"Orbit Pizza Delivery","id":"orbit-pizza-delivery"},{"kind":"page","name":"Menu","app":"Orbit Pizza Delivery","appId":"orbit-pizza-delivery"},{"kind":"page","name":"Order","app":"Orbit Pizza Delivery","appId":"orbit-pizza-delivery"},{"kind":"page","name":"My Orders","app":"Orbit Pizza Delivery","appId":"orbit-pizza-delivery"},{"kind":"record","name":"Pizza Menu Item"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "5ddf8d4c-961f-4480-959d-5f7bec067b25"
pageDesign: 2
createdAt: "2026-12-02T08:44:59.655Z"
runningAt: "2026-12-02T08:45:00.041Z"
runner: {"clientId":"0925fa7d-0407-401f-8952-b8029bfddd3d","email":"shailendra.singh@unifyapps.com","claudeSessionId":"pizza-orbit-1"}
---
## Plan

Goal: Orbit Pizza Delivery — a pizza delivery app on orbit.uat.unifyapps.com

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | Pizza Menu Item |  | running | 1 |
| t2 | object | Pizza Customer |  | running | 1 |
| t3 | object | Pizza Order |  | running | 1 |
| t4 | record | Pizza Menu Item | t1 | pending | 0 |
| t5 | app | Orbit Pizza Delivery |  | done | 1 |
| t6 | page-layout | Menu | t5 | pending | 0 |
| t7 | page-layout | Order | t5 | pending | 0 |
| t11 | page-layout | My Orders | t5 | pending | 0 |
| t8 | page-bind | Menu | t6, t1, t7, t13 | pending | 0 |
| t9 | page-bind | Order | t7, t1, t3, t11, t14 | pending | 0 |
| t10 | page-bind | My Orders | t11, t3 | pending | 0 |
| t12 | page-review | Menu | t8 | pending | 0 |
| t13 | page-review | Order | t9 | pending | 0 |
| t14 | page-review | My Orders | t10 | pending | 0 |
| t15 | publish | Orbit Pizza Delivery | t12, t13, t14 | pending | 0 |

### t1 · Create the Pizza Menu Item object

Body:
Create a new UnifyApps Storage object named exactly "Pizza Menu Item" on this solution, using the object MCP tools.
Fields it must hold: name (single line text, required, the pizza's name), description (multi line text, the toppings), price (number, 2 decimals, the price in the tenant's currency), category (single line text, one of Classic, Veg, Premium), available (boolean, default true).
Before creating, search the tenant for an object of that name; if one exists, read it and add only the missing fields instead of making a second one.
Leave the object's records empty; the seed task t4 fills them.
Read the object back after the save and quote, in readBack, the object's id, its name and the list of field names with their types.
Report ids.entity as the object's id.

Proof: The object Pizza Menu Item reads back by id with fields name, description, price, category, available and the types named above.

### t2 · Create the Pizza Customer object

Body:
Create a new UnifyApps Storage object named exactly "Pizza Customer" on this solution, using the object MCP tools.
Fields it must hold: fullName (single line text, required), phone (single line text), email (single line text), address (multi line text, the delivery address).
Before creating, search the tenant for an object of that name; if one exists, read it and add only the missing fields instead of making a second one.
Leave the records empty: the ordering flow writes the customer's details onto the order itself.
Read the object back after the save and quote, in readBack, the object's id, its name and the list of field names with their types.
Report ids.entity as the object's id.

Proof: The object Pizza Customer reads back by id with fields fullName, phone, email, address and the types named above.

### t3 · Create the Pizza Order object

Body:
Create a new UnifyApps Storage object named exactly "Pizza Order" on this solution, using the object MCP tools.
Fields it must hold: customerName (single line text, required), customerPhone (single line text), deliveryAddress (multi line text), pizzaName (single line text, required), quantity (number, whole numbers, required, default 1), unitPrice (number, 2 decimals), totalPrice (number, 2 decimals), status (single line text, required, default New, the values New, Preparing, Out for delivery, Delivered), placedAt (date time, required, default the current time).
Do not add a relation or lookup field to another object: the app writes plain values, so the pages stay simple.
Before creating, search the tenant for an object of that name; if one exists, read it and add only the missing fields instead of making a second one.
Read the object back after the save and quote, in readBack, the object's id, its name, the list of field names with their types, and the exact status field type and its values.
Report ids.entity as the object's id.

Proof: The object Pizza Order reads back by id with fields customerName, customerPhone, deliveryAddress, pizzaName, quantity, unitPrice, totalPrice, status, placedAt and the types named above; the status values New, Preparing, Out for delivery, Delivered are quotable.

### t4 · Seed six pizza menu items

Body:
Using the Pizza Menu Item object created by task t1, whose id the router supplies as objects_menu_id, create six records so the menu page has real data.
The six pizzas: Margherita, 32.00, Classic, available true, description Tomato, mozzarella, basil; Pepperoni, 38.00, Classic, available true, description Pepperoni, mozzarella; Veggie Supreme, 36.00, Veg, available true, description Peppers, olives, onion, mushroom; Truffle Mushroom, 48.00, Premium, available true, description Mushroom, truffle cream, parmesan; BBQ Chicken, 44.00, Premium, available true, description Chicken, BBQ sauce, red onion; Hawaiian, 35.00, Classic, available false, description Ham, pineapple.
Write these through the object MCP tools, never by hand into the tenant screen.
Do not create a seventh item and do not touch any other object.
Read the records back and quote, in readBack, the six names with their prices and available flags, and the record ids.
Report ids.entity as the Pizza Menu Item object id with the created record ids.

Proof: Reading the Pizza Menu Item object returns exactly the six named pizzas with the listed prices and available flags.

### t5 · Create the Orbit Pizza Delivery app with its three pages and store its look

Body:
Create a new no-code app with the id orbit-pizza-delivery and the name Orbit Pizza Delivery in this solution, and give it exactly three pages with these titles and routes: Menu, the landing page, route /menu; Order, route /order; My Orders, route /orders.
Use the application-builder MCP tools; read the app builder's own skill and knowledge before you start, as your instructions say.
Store the app look the router gives you as the App look line, exactly as it reads, on the app the plan created; no page is built before it is stored.
Give the app a warm pizzeria look: a header naming the shop, a warm accent and a simple light theme. No sign-in, no roles, no navigation guard: anyone may open it.
Build no page content in this task; the layouts of the three pages are tasks t6, t7 and t11 of this same plan.
Do not create further pages and do not rename the three above.
Read the app back and quote, in readBack, the app id, its name and the exact list of page titles with their route paths.
Report ids.entity as the app id.

Proof: The app Orbit Pizza Delivery reads back with exactly the pages Menu, Order and My Orders and their routes /menu, /order, /orders, and the app look line is stored and read back.
Result IDs: {"entity":"orbit-pizza-delivery","theme":"e_6b0fdaeff778261c39013719","page.menu":"e_6b0fdb04dfeb7c2b38ec3af1","page.order":"e_6b0fdb04f778261c3901377d","page.orders":"e_6b0fdb04dfeb7c2b38ec3af8"}
Read back: Orbit Pizza Delivery orbit-pizza-delivery: create_app returned created:true, appId orbit-pizza-delivery, entity id orbit-pizza-delivery, entityType e_interface.
Read back: Orbit Pizza Delivery orbit-pizza-delivery: get_app_overview read back name "Orbit Pizza Delivery", appType WEB, mode config, access PUBLIC, baseDeviceVariant desktop.
Read back: Orbit Pizza Delivery orbit-pizza-delivery: get_app_overview components read back exactly three pages, Menu e_6b0fdb04dfeb7c2b38ec3af1, Order e_6b0fdb04f778261c3901377d and My Orders e_6b0fdb04dfeb7c2b38ec3af8, plus the app global page; no other page.
Read back: Orbit Pizza Delivery orbit-pizza-delivery: get_page_paths read back pages menu /menu, order /order, orders /orders with params [] and problems [].
Read back: Orbit Pizza Delivery orbit-pizza-delivery: create_pages returned created Menu e_6b0fdb04dfeb7c2b38ec3af1, Order e_6b0fdb04f778261c3901377d, My Orders e_6b0fdb04dfeb7c2b38ec3af8, with warnings "'Menu' (e_6b0fdb04dfeb7c2b38ec3af1) is at /menu", "'Order' (e_6b0fdb04f778261c3901377d) is at /order", "'My Orders' (e_6b0fdb04dfeb7c2b38ec3af8) is at /orders".
Read back: Orbit Pizza Delivery orbit-pizza-delivery: get_app_theme read back ownedByApp true, standard false, themeId e_6b0fdaeff778261c39013719, version 1, defaultScheme light, radius Rounded, typography.textFont var(--font-figtree), baseFontSizePx 14.
Read back: Orbit Pizza Delivery orbit-pizza-delivery: get_app_theme colors read back primary #C8321E, secondary #C8321E, gray #7A6259, text #2B1A15, background #FFFFFF, workspace #FFF8F2, navigation #FFFFFF, success #2E7D32, warning #9A6700, error #C0392B, and 31 --ds-* names with values, --ds-gap-inside 8px, --ds-gap-between 24px, --ds-text-size-1 12px to --ds-text-size-5 48px, --ds-weight-regular 400, --ds-weight-strong 600, --ds-radius-small/medium/large set.
Read back: Orbit Pizza Delivery orbit-pizza-delivery: get_app_settings panel theme read back defaultThemeId e_6b0fdaeff778261c39013719 at app version 6.
Read back: Orbit Pizza Delivery orbit-pizza-delivery: set_app_visibility returned updated true, stored {type: PUBLIC}, warnings []; public only because this task body says anyone may open it (no sign-in, no roles, no navigation guard), and rule 1 of ua-secure-by-default allows it on exactly those words.
Note: speed: 340s and 19 tool calls for one app task (create_app, create_pages, theme write and read-backs).
Note: App look stored on the theme path, not in the app header: node skills/app-craft/scripts/app-look-args.mjs theme --look-file &lt;work&gt;/look.txt --app-id orbit-pizza-delivery --out-dir &lt;work&gt; wrote theme-args.json and typography-args.json, then set_app_theme (themeId e_6b0fdaeff778261c39013719) and set_theme_typography both returned ok; the script printed no header-args.json because this is a new app. App look line: app look · Orbit Pizza Delivery: warm pizzeria counter, tomato red on cream, kraft-paper warmth · light because a walk-in orders from a phone in a bright room · use demo because the person shows this finished product once to convince someone · primary #C8321E / #A82715 / #7E1D10 · page #FFF8F2 · surface #FFFFFF / #FDEDE3 · text #2B1A15 / #7A6259 · borders #E8D5C8 / #D8BFAE · status #2E7D32 / #9A6700 / #C0392B · font Figtree (warm, plain, legible) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 4px / 8px / 12px · compact · gaps 8 inside / 24 between · groups one bordered card per pizza and one card around the order form · depth borders with one soft shadow on the order card · icons Lucide outlined, 16 and 20px, 1.5px stroke · bold the price on every menu row, large and heavy at the end of each row · motion one short fade-up of the list after a refresh, none on load · brand none named, the tenant icon registry holds no pizza glyph · not a dark neon delivery look with a green button because it is the default food-app skin and reads as a chain, not a local shop · leads the menu list and its prices, then Add to order; header and footer step back
Note: handover: app orbit-pizza-delivery pages Menu e_6b0fdb04dfeb7c2b38ec3af1 at /menu, Order e_6b0fdb04f778261c3901377d at /order, My Orders e_6b0fdb04dfeb7c2b38ec3af8 at /orders; page layouts t6/t7/t11 apply the app theme e_6b0fdaeff778261c39013719 (light, Figtree, radius Rounded) through tokens and --ds-* names, never hex.
Note: handover: the app access is PUBLIC (anyone with the link), the app menu is empty and no menu items exist; t5 added none because the task names no menu, and a menu item for a page may only be added after its layout exists.
Note: handover: the Menu page's lead header band (shop name and one warm line of copy) is page content and belongs to the Menu layout task t6; the app header holds no look block and the App look line says header and footer step back.
Note: The three pages arrived with the platform's own 3-block scaffold each and nothing else; t5 built no page content, as its body says.
Note: builder URL: https://orbit.uat.unifyapps.com/p/0/interfaces/orbit-pizza-delivery/builder/page/e_6b0fdb04dfeb7c2b38ec3af1
Note: feedback:
Bug: the App look line reaches a builder with exact tokens replaced by a placeholder, so it cannot be stored as it reads from the message alone.
Context: app task t5, plan e_6b0fda8bf778261c390135e7; the batch file and every tool read of the line render its colour-scheme word as "[agent secret]", while the same line on disk in specs/orbit-pizza-delivery-a-pizza-delivery-app-on-e_6b0fda8b466277122d96bf43.md holds the real word.
Where: UnifyApps Headless
Evidence: the message line and the batch file both show "· [agent secret] because a walk-in orders from a phone in a bright room ·", while app-look-args.mjs plus scripts/lib/app-look.mjs require /\b(light\|dark)\s+because\s+\S/ and refuse the line otherwise; writing the message text to look.txt verbatim stores a placeholder word and produces the wrong theme.
Cause: Suspected: a redaction pass on plan text before it reaches a builder, applied to the plan file and the message but not to the spec file.
Regression: write the batch's App look line to look.txt verbatim and run the app-look-args.mjs theme command; it fails or stores a placeholder colour scheme, while the same line read from the spec file succeeds.

### t6 · Lay out the Menu page

Body:
In the app Orbit Pizza Delivery, whose id the router supplies as app_id, lay out the Menu page: a header band with the shop name and one warm line of copy, then a menu list area.
The menu list shows one bordered card per pizza with the name, the category, the description and the price as currency, plus an icon placeholder since the objects hold no picture.
Above the list put a search box over the name and a category filter with the options All, Classic, Veg, Premium.
Each card carries an Add to order button; its action is wired by the page-bind task t8 of this same plan.
Use the app builder's design skill and the look already stored on the app; never write a raw colour of your own. Do not touch another page.
Read the page back and quote, in readBack, the page id, the component tree summary and the data sources with their names, and the design report naming the three planned regions header band, menu list and order buttons.

Proof: The Menu page reads back with a header band, a search box, a category filter and a menu list of one card per pizza showing name, category, description and price.

### t7 · Lay out the Order page

Body:
In the app Orbit Pizza Delivery, whose id the router supplies as app_id, lay out the Order page as one order form card, with these inputs and their labels: customer name, phone, delivery address, a pizza picker, a quantity stepper with whole numbers, a default of 1 and a minimum of 1, and a read-only pair of lines showing the unit price and the total price.
Below the form, in the same card, put one primary button labelled Place order; the action it runs is wired by the page-bind task t9 of this same plan.
Under the form, outside the card, put a confirmation area holding a short placed line and a link to the My Orders page; it stays hidden until an order is placed.
Handle the state where no pizza is chosen yet: the price lines, the total and the Place order button are disabled and one line tells the person to choose a pizza.
Use the app builder's design skill and the look already stored on the app; never write a raw colour of your own. Do not touch another page.
Read the page back and quote, in readBack, the page id, the component tree summary, the input names and the data sources with their names, and the design report naming the three planned regions order form card, place button and confirmation area.

Proof: The Order page reads back with the customer name, phone, delivery address, pizza picker, quantity stepper, unit price and total lines, the Place order button inside the form card, and the hidden confirmation area with its link to the My Orders page.

### t11 · Lay out the My Orders page

Body:
In the app Orbit Pizza Delivery, whose id the router supplies as app_id, lay out the My Orders page: a page header band with the title My Orders and a refresh button beside it, then an order list area with one card per order, and an empty state block.
Each order card shows the pizza name as its title, the quantity, the total price as currency, the placed time, and a status badge at the right of the title line.
Place the empty state block below the list with a short line saying that no order has been placed yet; it stays hidden while orders exist. Do not put a link or a button on it.
The refresh action and the list binding are wired by the page-bind task t10 of this same plan.
Use the app builder's design skill and the look already stored on the app; never write a raw colour of your own. Do not touch another page.
Read the page back and quote, in readBack, the page id, the component tree summary and the data sources with their names, and the design report naming the three planned regions page header, order list and empty state.

Proof: The My Orders page reads back with a header band holding the title and a refresh button, an order card list with a status badge, and the empty state block.

### t8 · Bind the Menu page to the menu object

Body:
On the Menu page of the app Orbit Pizza Delivery, whose ids the router supplies as app_id and page_menu_id, wire the page's data and actions. The Pizza Menu Item object id comes as objects_menu_id.
Data source: read the Pizza Menu Item object with the filter available equals true, and bind its rows to the menu list; apply the search box to the name and the category filter to the category, so the list shows only the rows that match both.
Currency: show the price as the tenant's currency with two decimals; when the stored value arrives as text, cast it in the binding, never in the object.
Action of the Add to order button: set the app variable chosenPizzaName to the card's pizza name and open the Order page's route.
Empty state: when the filtered list holds no row, show one short line over the list saying that nothing matches; never leave a blank area.
Mental model for the builder: this page is built after the app and its own layout, and its only write is the app variable.
Do not change the layout this same plan already gave the page, and do not touch another page.
Read the page back and quote, in readBack, the data source with its filter, the currency format, the chosenPizzaName variable and the Add to order action with each of its steps, plus the design report.

Proof: The Menu page reads back with a data source filtering Pizza Menu Item on available = true, the currency format on the price, the search and category filters applied to the list, the chosenPizzaName variable and the Add to order action that opens the Order page route.

### t9 · Bind the Order page's place-order action

Body:
On the Order page of the app Orbit Pizza Delivery, whose ids the router supplies as app_id and page_order_id, wire the page's data and actions. The Pizza Menu Item object id comes as objects_menu_id and the Pizza Order object id as objects_order_id.
Data source: read the Pizza Menu Item object filtered to available equals true, and use those rows as the pizza picker's options, labelled with the name and valued by the name.
Prefill: when the app variable chosenPizzaName holds a name, put it into the picker and fill the unit price from the matching menu row; a person who opens the Order page without that variable gets an empty picker and no price.
Action of the Place order button: create a Pizza Order record with customerName, customerPhone and deliveryAddress from the form, pizzaName from the picker, quantity from the stepper, unitPrice and totalPrice computed as unit price times quantity, status New and placedAt the current time; on success clear the form, fill the confirmation area with a short placed line and reveal its link to the My Orders page; on failure keep the form filled and show the error text in that area instead.
Guard the button: while the picker or the customer name is empty, the button stays disabled and no record is written.
Do not change the layout this same plan already gave the page, and do not touch another page.
Read the page back and quote, in readBack, the data source, the prefill, and the Place order action with each step and the fields it writes, plus the design report.

Proof: The Order page reads back with the menu data source, the prefill from chosenPizzaName, and a Place order action that creates a Pizza Order with the named fields, reveals the placed line and opens the My Orders page.

### t10 · Bind the My Orders page to the order object

Body:
On the My Orders page of the app Orbit Pizza Delivery, whose ids the router supplies as app_id and page_orders_id, wire the page's data and actions. The Pizza Order object id comes as objects_order_id.
Data source: read the Pizza Order object sorted by placedAt with the newest first, and bind its rows to the order list.
Each card shows the pizza name, the quantity, the total price as the tenant's currency, the placed time and a status badge: New quiet grey, Preparing amber, Out for delivery blue, Delivered green. Read the status value as text so a stored value and a plain string both match.
Refresh: run the same read again from the refresh button and once on page load, so an order placed on the Order page appears here without a manual reload.
Empty state: when the read returns no row, show the page's empty state block and hide the list; hide the empty state again as soon as a row exists.
Do not change the layout this same plan already gave the page, and do not touch another page.
Read the page back and quote, in readBack, the data source with its sort, the badge mapping, the refresh action and the empty state toggle, plus the design report.

Proof: The My Orders page reads back with a data source on Pizza Order sorted newest first, the four status badge styles, the refresh action that re-runs the read on load and on the button, and the empty state toggle.

### t12 · Review the Menu page as its user

Body:
Review the Menu page of the app Orbit Pizza Delivery, whose app id the router supplies as app_id, as its user would see it.
Read the app builder's own review checklist before you judge anything, and take your two pictures as your own instructions say.
Judge what the page shows: whether the header band reads as a pizza shop, whether the menu list shows the seeded pizzas with their prices and categories, whether the search box and the category filter change the rows shown, and whether the Add to order button reaches the Order page.
Judge what a picture cannot show: the empty state line, the currency format, and whether the list is bound to the object rather than to sample values typed into the page.
Report each finding as one line naming the page, the part and the one change you want, and say plainly when there is none.
Do not change anything on the tenant: you only read, take your pictures and report.

Proof: A review report for the Menu page with two pictures and either no finding or one line per finding naming the page, the part and the change wanted.

### t13 · Review the Order page as its user

Body:
Review the Order page of the app Orbit Pizza Delivery, whose app id the router supplies as app_id, as its user would see it.
Read the app builder's own review checklist before you judge anything, and take your two pictures as your own instructions say.
Judge what the page shows: the customer name, phone, delivery address, pizza picker and quantity inputs with their labels, the price lines, and the Place order button's enabled and disabled states.
Judge the state with no pizza chosen and the state where a pizza arrives from the Menu page: the picker must be filled with that name and the price lines must follow the quantity.
Judge what a picture cannot show: that placing an order writes a Pizza Order record with the customer's details, the quantity, the unit price, the total and the status New.
Report each finding as one line naming the page, the part and the one change you want, and say plainly when there is none.
Do not change anything on the tenant: you only read, take your pictures and report.

Proof: A review report for the Order page with two pictures and either no finding or one line per finding naming the page, the part and the change wanted.

### t14 · Review the My Orders page as its user

Body:
Review the My Orders page of the app Orbit Pizza Delivery, whose app id the router supplies as app_id, as its user would see it.
Read the app builder's own review checklist before you judge anything, and take your two pictures as your own instructions say.
Judge what the page shows: the header band with its title and refresh button, the order cards with the pizza name, quantity, total, placed time and status badge, and the empty state block when there is no order.
Judge the refresh: an order placed on the Order page must appear here after the button is pressed or the page is opened again.
Judge what a picture cannot show: that the badges follow the status values, and that the list reads the object rather than a fixed sample list.
Report each finding as one line naming the page, the part and the one change you want, and say plainly when there is none.
Do not change anything on the tenant: you only read, take your pictures and report.

Proof: A review report for the My Orders page with two pictures and either no finding or one line per finding naming the page, the part and the change wanted.

### t15 · Publish the Orbit Pizza Delivery app

Body:
Publish the app Orbit Pizza Delivery, whose id the router supplies as app_id, on this tenant.
The person approved this publish in this build; send it only after the three page reviews t12, t13 and t14 of this plan are settled.
Use the application-builder publish tool and change nothing about the app's content in this task.
After the publish answers, read the published app's address back and open it once in a browser to check the Menu page loads with the seeded pizzas.
Do not deploy any automation and publish nothing but this app.
Read the result back and quote, in readBack, the publish result line, the published address and what the browser showed.

Proof: The publish tool answers ok for the app Orbit Pizza Delivery, and the published address loads the Menu page showing the seeded pizzas.

