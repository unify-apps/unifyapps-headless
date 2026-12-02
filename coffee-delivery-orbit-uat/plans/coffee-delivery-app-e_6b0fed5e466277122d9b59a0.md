---
nebula: 3
specId: "e_6b0fed5df778261c3906663c"
mode: "sonic"
title: "Coffee Delivery App"
owner: {"clientId":"75e38f4b-d6b5-4146-ab3e-92fe1fad74d9","email":"shailendra.singh@unifyapps.com","userId":40561}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"app","name":"Coffee Delivery","id":"coffee-delivery"},{"kind":"page","name":"Menu","appId":"coffee-delivery","app":"Coffee Delivery"},{"kind":"page","name":"Cart","appId":"coffee-delivery","app":"Coffee Delivery"},{"kind":"page","name":"Checkout","appId":"coffee-delivery","app":"Coffee Delivery"},{"kind":"page","name":"Order placed","appId":"coffee-delivery","app":"Coffee Delivery"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "d5ebc399-0ada-43fc-8fdd-daf2f6faa29f"
pageDesign: 2
createdAt: "2026-12-02T10:05:18.285Z"
runningAt: "2026-12-02T10:05:18.690Z"
runner: {"clientId":"75e38f4b-d6b5-4146-ab3e-92fe1fad74d9","email":"shailendra.singh@unifyapps.com","claudeSessionId":"coffee-orbit-uat"}
---
## Plan

Goal: Coffee Delivery App

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | app | Coffee Delivery |  | done | 1 |
| t2 | page-layout | Menu | t1 | running | 1 |
| t3 | page-layout | Cart | t1 | running | 1 |
| t4 | page-layout | Checkout | t1 | running | 1 |
| t5 | page-layout | Order placed | t1 | running | 1 |
| t6 | page-review | Menu | t2 | pending | 0 |
| t7 | page-review | Cart | t3 | pending | 0 |
| t8 | page-review | Checkout | t4 | pending | 0 |
| t9 | page-review | Order placed | t5 | pending | 0 |

### t1 · Create the Coffee Delivery app and store its look

Body:
Read the live app list first with the application-builder read for the app id coffee-delivery, and confirm no app of the name Coffee Delivery exists.
Create one new app named Coffee Delivery with the id coffee-delivery, and store the app look line the dispatch message gives you, exactly as written, in the same step.
The app is a no-code web app; it holds no object and no data connection.
Name the app's navigation from the four pages below, so the menu of the published app links Menu, Cart, Checkout and Order placed.
Set the app's home to the Menu page once that page exists.
Store the look with the app-look arguments script over the look line file, on the theme path when set_app_theme is available and on the header path when it is not, and read the stored look back.

Proof: The app list shows an app with the id coffee-delivery and the name Coffee Delivery. The stored look reads back with the primary, page, surface, text, borders and status colours, the font Manrope and the radius values from the line.
Result IDs: {"entity":"coffee-delivery","app":"coffee-delivery","theme":"e_6b0fed95dfeb7c2b38f1c0c5"}
Read back: Coffee Delivery [coffee-delivery]: get_app_overview returned ok:true, interfaceId "coffee-delivery", name "Coffee Delivery", appType WEB, mode config, access PRIVATE, baseDeviceVariant desktop — an app of that id and name exists.
Read back: Coffee Delivery theme e_6b0fed95dfeb7c2b38f1c0c5: get_app_theme (includeCssVars true) read back name "Coffee Delivery theme", defaultScheme light, radius Rounded, colors primary #6F4E37, secondary #6F4E37, gray #6B5B4E, text #221A14, background #FFFFFF, workspace #FBF7F2, navigation #FFFFFF, success #2F6B4F, warning #9A6A1F, error #9E2B2B.
Read back: Coffee Delivery theme e_6b0fed95dfeb7c2b38f1c0c5: get_app_theme typography reads textFont var(--font-manrope), baseFontSizePx 14, and effectiveCssVars light holds --fontFamily-text var(--font-manrope) and --fontFamily-display var(--font-manrope) — the font Manrope from the line.
Read back: Coffee Delivery theme e_6b0fed95dfeb7c2b38f1c0c5: get_app_theme effectiveCssVars light reads the line's surface, borders, text and status colours — --bg-secondary #F4EDE5, --bg-tertiary #EFE7DE, --bg-quaternary #E3D8CC, --border-primary #E3D8CC, --border-secondary #EFE7DE, --text-secondary #6B5B4E, --palette-brand-500 #5A3E2B, --palette-brand-800 #3E2A1D, --ds-success var(--palette-success-600), --ds-warning var(--palette-warning-600), --ds-error var(--palette-error-600).
Read back: Coffee Delivery theme e_6b0fed95dfeb7c2b38f1c0c5: get_app_theme effectiveCssVars light reads the line's radius and size values — --ds-radius-small var(--radius-sm), --ds-radius-medium var(--radius-md), --ds-radius-large var(--radius-xl) on radius preset Rounded, --ds-text-size-1 12px, -2 14px, -3 18px, -4 30px, -5 48px, --ds-weight-regular 400, --ds-weight-strong 600, --ds-gap-inside 8px, --ds-gap-between 24px.
Read back: Coffee Delivery [coffee-delivery]: get_navigation returned version 2, applicationType WEB, primary [] and secondary [], defaultPageId "" — the menu is still empty because no page of this app exists yet.
Unverified: The app list entry for the id coffee-delivery: read with get_app_overview on the planned id only; a name search of the app list (search_app or a list read) was not run, so the id and name are proven on the app record itself, not on a list screen.
Note: App look line stored verbatim, theme path: skills/app-craft/scripts/app-look-args.mjs theme over look.txt wrote theme-args.json and typography-args.json; set_app_theme returned action created, themeId e_6b0fed95dfeb7c2b38f1c0c5, version 0; set_theme_typography returned action updated, version 1.
Note: App look: app look · Coffee Delivery: warm roast-house, kraft paper and espresso · light because customers order in daylight at a bright counter · use demo because it is a customer-facing ordering app a person meets a few times · primary #6F4E37 / #5A3E2B / #3E2A1D · page #FBF7F2 · surface #FFFFFF / #F4EDE5 · text #221A14 / #6B5B4E · borders #E3D8CC / #EFE7DE · status #2F6B4F / #9A6A1F / #9E2B2B · font Manrope (calm, warm, clear) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 6px / 10px / 16px · comfortable · gaps 8 inside / 24 between · groups cards around each drink and each order line, sections open on the page colour · depth flat, borders only · icons one line set, 1.5px stroke, 16 and 20px · bold the drink card with its price and quantity stepper, laid across the top of the menu · motion the cart count ticking up when a drink is added · brand none named · not white cards with a blue button on each because that fits any ordering app · leads the drinks and their prices; steps back the delivery form and the sign-in — stored on the theme path (set_app_theme is available on this tenant).
Note: handover: app id is coffee-delivery (interfaceId coffee-delivery), appType WEB, mode config, access PRIVATE; theme id e_6b0fed95dfeb7c2b38f1c0c5 holds the app look, so no page carries a look block and pages must use theme tokens / --ds-* names, never hex.
Note: handover: the app menu is NOT set — get_navigation reads primary [], defaultPageId "". apply_navigation_edits refuses a PAGE item for a page that does not exist yet, and no page of coffee-delivery exists at this point, so the four items (Menu, Cart, Checkout, Order placed) and the home must be added by a later task once those pages exist: apply_navigation_edits {appId: "coffee-delivery", ops: [{op: "addItem", list: "primary", item: {type: "PAGE", name: "Menu", icon: &lt;id from get_icon_options&gt;, pageId: &lt;Menu page id&gt;}}, … Cart, Checkout, Order placed]} then set defaultPageId to the Menu page id.
Note: Key file: /sandbox/workspace/coffee-delivery-orbit-uat/.sessions/coffee-orbit-uat/work/9b59a0-app-agent-1/look.txt (the App look line, verbatim); theme-args.json and typography-args.json beside it were consumed by set_app_theme and set_theme_typography.
Note: Builder URL: https://orbit.uat.unifyapps.com/p/0/interfaces/coffee-delivery/overview
Note: speed: 118s, 13 tenant/plan calls.

### t2 · Build the Menu page

Body:
Build the page Menu at the app path /menu in the Coffee Delivery app, and give the page its own look from the app look line the dispatch message carries.
Lay the page out as its design block says: a lead region of drink cards, a category strip, a cart bar and a quiet empty line.
Hold the menu in the app as its own list of drinks for Hot coffee, Cold coffee, Tea and Bakery, each drink with a name, a short description and a price, in the app as data the page reads, not from an object.
Keep the cart in session storage under the one name the state line of the Contract gives, written by this page and by Cart, and read by Cart and checkout.
The Add button on a drink card adds one of that drink to the cart; the quantity stepper on the card raises and lowers that drink's quantity, and a quantity of zero takes the drink out of the cart.
The cart bar shows the number of drinks in the cart and the running total, over the delivery fee of 2.00, and its button opens the Cart page.
Give the page its loading state with skeleton cards, its empty line for a category with no drinks, and a line for a menu that could not be read.

Proof: get_page_outlines and get_blocks on the Menu page show the category strip, the drink cards with their prices and steppers, the cart bar and the empty line.

### t3 · Build the Cart page

Body:
Build the page Cart at the app path /cart in the Coffee Delivery app, and give the page its own look from the app look line the dispatch message carries.
Lay the page out as its design block says: a lead region of cart lines, an order summary, a checkout action and a quiet empty line.
Read the cart from session storage under the one name the state line of the Contract gives, written by Menu and this page, and read by checkout.
Each cart line shows the drink name, its unit price, a quantity stepper and its line total, and carries a Remove that takes the drink out of the cart.
The order summary shows the subtotal, the flat delivery fee of 2.00, the tip and the grand total as labelled rows, and it re-adds the moment a quantity or a remove changes the cart.
The checkout button opens the Checkout page and is disabled while the cart holds no drink.
Give the page its empty state as a short line with a button back to the Menu, and a line for a cart that could not be read.

Proof: get_page_outlines and get_blocks on the Cart page show the cart lines, the order summary rows with the 2.00 delivery fee and the checkout button.

### t4 · Build the Checkout page

Body:
Build the page Checkout at the app path /checkout in the Coffee Delivery app, and give the page its own look from the app look line the dispatch message carries.
Lay the page out as its design block says: a lead region of delivery fields, an order summary, a tip choice and the place-order action.
The delivery fields are full name, phone, street address, city and a delivery note; the first four are required and each shows its message under the field when it is empty at the moment the order is sent.
Read the cart from session storage under the one name the state line of the Contract gives, and show the drinks, the subtotal, the flat delivery fee of 2.00, the tip and the total in the order summary.
Offer the tip as three chips, None, 10% and 15%, with None chosen at the start, and add the chosen tip into the total.
The place-order button is disabled while the order is being sent, and while it is disabled it shows that the order is being placed.
On success the page writes the order, its number, its estimated delivery time and the delivery address, to session storage under the order name of the state line, and opens the Order placed page. On a failure it keeps the fields and shows a line that the order could not be placed.

Proof: get_page_outlines and get_blocks on the Checkout page show the delivery fields with their required marks, the order summary, the three tip chips and the place-order button.

### t5 · Build the Order placed page

Body:
Build the page Order placed at the app path /order-placed in the Coffee Delivery app, and give the page its own look from the app look line the dispatch message carries.
Lay the page out as its design block says: a lead region with the order number and the estimated delivery time, a delivering-to region, a button back to the menu and a quiet line for a tab with no order.
Read the order from session storage under the one name the state line of the Contract gives, written by checkout.
Set the order number large, with a short confirmed line above it and the estimated delivery time under it, and show the delivery name, street and city the order was placed with.
The primary button opens the Menu page and starts a fresh visit, and the app's cart is left as the customer left it for that tab.
When session storage holds no order, show the quiet line with a button back to the Menu rather than an empty receipt.

Proof: get_page_outlines and get_blocks on the Order placed page show the order number, the estimated delivery time, the delivery address and the button back to the Menu.

### t6 · Review the Menu page

Body:
Review the Menu page of the Coffee Delivery app against its job line and its design block in the Contract.
Take your own two pictures of the page on this machine with the ua-browser command, as your instructions say.
Judge the page on what the customer came for: the drinks with their names, descriptions, prices and quantity steppers lead, the category strip is one row of chips and the cart bar reads the cart.
Check the loading state, the empty line for a category with no drinks and the line for a menu that could not be read.
Check the page follows the app look line: the one accent is used for the main action and the chosen chip, the font is Manrope, and no page invents a colour or a size.
Report one finding per line with the page and region it names, and say plainly which are the page's own and which are the platform's.

Proof: The review report names each region it judged, with the two page pictures attached, and lists every finding with the region it names.

### t7 · Review the Cart page

Body:
Review the Cart page of the Coffee Delivery app against its job line and its design block in the Contract.
Take your own two pictures of the page on this machine with the ua-browser command, as your instructions say.
Judge the page on what the customer came for: the cart lines with their quantities and line totals lead, the order summary reads subtotal, the 2.00 delivery fee, the tip and the total, and a quantity change re-adds the totals.
Check the empty state where the cart holds no drink, and the line for a cart that could not be read.
Check the checkout button is disabled while the cart is empty, and that the page follows the app look line with the one accent on the main action.
Report one finding per line with the page and region it names, and say plainly which are the page's own and which are the platform's.

Proof: The review report names each region it judged, with the two page pictures attached, and lists every finding with the region it names.

### t8 · Review the Checkout page

Body:
Review the Checkout page of the Coffee Delivery app against its job line and its design block in the Contract.
Take your own two pictures of the page on this machine with the ua-browser command, as your instructions say.
Judge the page on what the customer came for: the delivery fields lead, the order summary reads back the drinks, the subtotal, the 2.00 delivery fee, the tip and the total, and the tip chips offer None, 10% and 15%.
Check that a required field left empty shows its message under that field when the order is sent, and that the place-order button shows it is sending while it is disabled.
Check the page follows the app look line: one accent, the Manrope font, no colour or size of its own, and the delivery form on a phone at one column.
Report one finding per line with the page and region it names, and say plainly which are the page's own and which are the platform's.

Proof: The review report names each region it judged, with the two page pictures attached, and lists every finding with the region it names.

### t9 · Review the Order placed page

Body:
Review the Order placed page of the Coffee Delivery app against its job line and its design block in the Contract.
Take your own two pictures of the page on this machine with the ua-browser command, as your instructions say.
Judge the page on what the customer came for: the order number reads large with the estimated delivery time under it, and the delivering-to region shows the name, street and city the order was placed with.
Check the quiet state for a tab that holds no order, which shows a short line and a button back to the Menu rather than an empty receipt.
Check the page follows the app look line: one accent on the main action, the Manrope font, and no colour or size of its own.
Report one finding per line with the page and region it names, and say plainly which are the page's own and which are the platform's.

Proof: The review report names each region it judged, with the two page pictures attached, and lists every finding with the region it names.

