---
nebula: 3
specId: "e_6b1139c9896707208125e53c"
mode: "sonic"
title: "Online bakery shop with delivery (code app)"
owner: {"clientId":"020816a0-2a7c-4c03-bb88-f93b22afe8d4","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: [{"action":"publish","kind":"code-app","name":"BakeryShop"}]
touches: [{"kind":"object","name":"Product"},{"kind":"object","name":"Order"},{"kind":"code-app","name":"BakeryShop"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "9cf78059-5ba7-4405-b447-932cca6a5ec5"
pageDesign: 2
createdAt: "2026-12-03T09:43:37.989Z"
runningAt: "2026-12-03T09:43:38.396Z"
runner: {"clientId":"020816a0-2a7c-4c03-bb88-f93b22afe8d4","email":"shailendra.singh@unifyapps.com","claudeSessionId":"bakeryS1"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: Online bakery shop with delivery (code app)

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | Product |  | done | 1 |
| t2 | object | Order |  | done | 1 |
| t3 | record | Product | t1 | done | 1 |
| t4 | code-app | BakeryShop | t1, t2, t3 | done | 1 |
| t5 | code-publish | BakeryShop | t4 | done | 1 |

### t1 · Create the Product object

Body:
Read the live object list for Product first with get_objects.
Create object Product in one apply_object_batch create_object step.
Add field name as a required string.
Add field description as an optional string.
Add field price as a required number.
Add field category as an optional string.
Add field imageUrl as an optional string.
Add field available as an optional boolean, default true.

Proof: get_objects shows Product with every field the body lists, each with the type the body gives.
Result IDs: {"entity":"obj_8qfnh"}
Read back: Product: get_objects obj_8qfnh returned name "Product", pluralName "Products", fields [name, description, price, category, imageUrl, available], required [name, price], unmirroredFields []
Read back: Product: fieldDefinitions name type string required, description type string (optional), price type number required, category type string (optional), imageUrl type string (optional), available type boolean with default true
Read back: Product: settings.access external false, skipPermissionsFilter false (locked by default, ua-secure-by-default rule 1); store MONGO
Read back: Product: indexes [available_category_name (available asc, category asc, name asc)] status SUCCESS
Note: speed: Product · 3 records now (seeded by t3), catalog grows slowly, one row per product · reads: storefront catalog list (filter available EQUAL true, sort name) → index available_category_name (available asc, category asc, name asc) ; product-by-id read (order/checkout) → none needed · indexes: available_category_name SUCCESS · left without an index: none
Note: handover: Product object id is obj_8qfnh; name "Product", plural "Products"; fields name (string, required, nameField), description (string), price (number, required), category (string), imageUrl (string), available (boolean, default true). Wire the app's data source to obj_8qfnh, never to the name.
Note: no existing object named Product was on the tenant before this write (search kind=object query=Product returned only zz-bakery-test-product obj_9q0wu, a different name)
Note: speed: 2 calls to build and read back the object, under 1 second of tool time

### t2 · Create the Order object

Body:
Read the live object list for Order first with get_objects.
Create object Order in one apply_object_batch create_object step.
Add field customerName as a required string.
Add field phone as a required string.
Add field address as a required string.
Add field city as an optional string.
Add field items as a required string holding the cart lines as JSON text.
Add field subtotal and field deliveryFee and field total as required numbers.
Add field status as an optional string, default pending.
Add field deliveryDate as an optional string and field deliverySlot as an optional string.
Add field placedAt as an optional datetime.

Proof: get_objects shows Order with every field the body lists, each with the type the body gives.
Result IDs: {"entity":"obj_6j20x"}
Read back: Order: get_objects obj_6j20x returned name "Order", pluralName "Orders", fields [customerName, phone, address, city, items, subtotal, deliveryFee, total, status, deliveryDate, deliverySlot, placedAt], required [customerName, phone, address, items, subtotal, deliveryFee, total], unmirroredFields []
Read back: Order: fieldDefinitions customerName string required, phone string required, address string required, city string (optional), items string required (JSON text, format textarea), subtotal number required, deliveryFee number required, total number required, status string optional default "pending", deliveryDate string optional, deliverySlot string optional, placedAt integer format date-time dateFormat epoch (optional)
Read back: Order: settings.access external false, skipPermissionsFilter false (locked by default, ua-secure-by-default rule 1); store MONGO
Read back: Order: indexes [status_placed (status asc, placedAt desc)] status SUCCESS
Note: speed: Order · 0 records now, one row per placed order, grows with orders · reads: orders list (filter status EQUAL, sort placedAt desc) → index status_placed (status asc, placedAt desc) ; order confirmation read by record id → none needed · indexes: status_placed SUCCESS · left without an index: none
Note: handover: Order object id is obj_6j20x; name "Order", plural "Orders"; fields customerName (string, required, nameField), phone (string, required), address (string, required), city (string), items (string, required, holds the cart lines as JSON text), subtotal/deliveryFee/total (number, required), status (string, default pending), deliveryDate (string), deliverySlot (string), placedAt (integer, epoch millis date-time). Write the Order row to obj_6j20x, and send placedAt as epoch milliseconds, never a date string.
Note: no existing object named Order was on the tenant before this write (search kind=object query=Order returned only zz-bakery-test-order obj_y8ho6, zz-bakery-test-order-item obj_sbl70, zz-pizza-orders obj_4dia4, zz-pizza-order-items obj_v78te — different names)
Note: speed: 2 calls to build and read back the object, under 1 second of tool time

### t3 · Seed the Product catalog

Body:
Read the Product object id for Product with get_objects.
Create three Product rows with create_record on the Product object t1 made.
Row one is a Sourdough Loaf, category bread, price 24, available true.
Row two is a Chocolate Croissant, category pastry, price 12, available true.
Row three is a Red Velvet Cupcake, category cake, price 18, available true.
Name the object by the obj_ id t1 produced, never by its name.

Proof: get_records on the Product object shows the three rows the body names, each with its price and category.
Result IDs: {"entity":"obj_8qfnh"}
Read back: Product obj_8qfnh: get_records returned total 3 with Sourdough Loaf price 24 category bread available true, Chocolate Croissant price 12 category pastry available true, Red Velvet Cupcake price 18 category cake available true
Read back: Product obj_8qfnh: apply_record_edits returned results ok true for all three creates, recordIds e_6b113a4b6e722b213032c5ea (Sourdough Loaf), e_6b113a4b6e722b213032c5eb (Chocolate Croissant), e_6b113a4b6e722b213032c5ec (Red Velvet Cupcake)
Read back: Product obj_8qfnh: get_records filtered available EQUAL true returned total 3, all three rows present with their price and category
Note: handover: three Product rows seeded in obj_8qfnh — Sourdough Loaf (24, bread), Chocolate Croissant (12, pastry), Red Velvet Cupcake (18, cake), all available true; record ids e_6b113a4b6e722b213032c5ea, e_6b113a4b6e722b213032c5eb, e_6b113a4b6e722b213032c5ec. The storefront's available filter returns exactly these three.
Note: speed: 2 calls (one apply_record_edits for all three rows, one get_records read-back), under 1 second of tool time

### t4 · Build the BakeryShop code app

Body:
Create the code app BakeryShop with create_code_app, then read it back with get_code_app.
Download its branch with get_branch_codebase and work in the localPath it answers.
Build a storefront page that lists every available Product row in a card grid with name, description, price and an Add to cart button.
Build a cart view that holds the chosen lines, shows the subtotal, a flat 10 delivery fee and the total, and lets a line be changed or removed.
Build a checkout page with a form for customerName, phone, address, city, deliveryDate and deliverySlot, validated before it submits.
On submit write one Order row through the app's data source for the Order object, with items as JSON text, subtotal, deliveryFee, total, status pending and placedAt.
Show a confirmation page with the order id, the total and the chosen delivery date and slot.
Wire the app's data sources to the Product object t1 made and the Order object t2 made, using their obj_ ids.
Hold the branch, pull, then push the whole change so the engine builds it, and read the build result.

Proof: get_code_app shows BakeryShop with manifest.mode code and the pushed commit head; the engine build for that commit succeeded.
Result IDs: {"entity":"app-99b4c544d0b6"}
Read back: BakeryShop app-99b4c544d0b6: get_code_app returned ok true, name "BakeryShop", interfaceRecord {"exists": true, "version": 2, "mode": "code", "security": "PUBLIC"}, defaultBranch "main", head {"sha": "b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f", "message": "BakeryShop storefront, cart, checkout and confirmation", "date": "2026-12-03T09:54:40Z"}, busy false
Read back: BakeryShop app-99b4c544d0b6: the engine built and committed the pushed change — list_code_app_versions saved[0] {"sha": "b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f", "message": "BakeryShop storefront, cart, checkout and confirmation", "author": "Shailendra", "date": "2026-12-03T09:54:40Z"} above "Created BakeryShop" dfb8dece5e3e276cb46c1349a872da1290d95e37; get_code_hold answered savedFiles [] builtAsSaved false
Read back: BakeryShop app-99b4c544d0b6: compare_code_versions to the head commit b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f answered ok true, same true, files 0 against a head download that returned pulled true, files 110
Read back: BakeryShop app-99b4c544d0b6: the committed app/src/data/bindings.ts names ENTITY { product: 'obj_8qfnh', order: 'obj_6j20x' } and FETCH id "e_6b113aeb896707208125ed13" (create "e_6b113aeb896707208125ed1d"), and the checkout writes through it
Read back: BakeryShop app-99b4c544d0b6: the committed routes are app/src/routes/Storefront.tsx, Cart.tsx, Checkout.tsx and Confirmation.tsx with app/src/components/ShopLayout.tsx over app/src/data/products.ts (available EQUAL true), orders.ts (create + read one by id), lib/store.ts (lines, subtotal, DELIVERY_FEE 10, total) and lib/delivery.ts (slots); local build green (tsc -b exit 0, oxlint 0 errors, vite build "✓ built in 1.26s")
Unverified: Publish: the app is not published — deployment.deployed false; the spec's ready-when line 'publish BakeryShop' waits for a code-publish task.
Unverified: Signed-out storefront: the PUBLIC setting is proved only by a signed-out load of the real published link, which does not exist until the app is published; the preview always runs inside the tenant session.
Unverified: A live write of one Order row through the app's CREATE binding at run time was not exercised (no browser step in this task); the binding ids, the payload field names and placedAt as Date.now() epoch millis are sent as the Order object schema requires.
Note: speed: 1182 s wall and 41 tool calls for the whole t4 build (app created, data sources provisioned, 5 screens written, local build, push, build read back).
Note: handover: BakeryShop is code app app-99b4c544d0b6 (interfaceRecord.mode "code", defaultBranch "main", head b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f, preview https://ai-factory.engineering.unifyapps.com/agent-api/preview/b/app-99b4c544d0b6/main/). Its five storage dataSources are e_6b113aeb896707208125ed13 (fetch), e_6b113aeb6e722b213032ca70 (fetchOne), e_6b113aeb896707208125ed1d (create), e_6b113aeb6e722b213032ca75 (update), e_6b113aeb896707208125ed21 (delete). A code-publish task publishes this app.
Note: Change check: code-app BakeryShop · routes in App.tsx (template Home replaced by the shop layout over /, /cart, /checkout, /confirmation) · readers: the app's own router only, no page, automation or agent · kept the engine-owned files (vite.config.ts, main.tsx, index.css) and all three template sign-in routes /login, /forgot-password, /update-password exactly as the template ships them.
Note: Change check: code-app BakeryShop · settings panel security · read by nothing else (a new app; no page or automation reads its privacy) · set to PUBLIC because the accepted spec's assumption says 'No sign-in wall in front of the storefront' and the plan's ready-when list is about the app's code; the batch body names no privacy, so it is called out here rather than assumed silently.
Note: Ripple: only this — the app is new, the solution cache held no app before it, and no page, automation or agent reads it.
Note: No plan change: the storefront's available filter matches the three seeded Product rows the handover named (Sourdough Loaf 24, Chocolate Croissant 12, Red Velvet Cupcake 18).
Note: feedback:
Bug: A push_code_patch that answers PLATFORM_UNREACHABLE/HTTP 504 has in fact landed on the branch, and every retry while that request is still in flight answers busy although no answer to the first call is ever coming.
Context: push_code_patch {appId: app-99b4c544d0b6, holdId: f11db9e022fa4691a0f959e820e9276f, localPath: app-99b4c544d0b6/main} after hold_code_branch returned head dfb8dece5e3e276cb46c1349a872da1290d95e37; surface scripts/mcp-bridge.mjs pushFromCheckout.
Where: mcp-tool
Evidence: first push raised UaError: Tenant MCP returned HTTP 504 at mcp-bridge.mjs:1146 inside pushFromCheckout (~60 s), then two identical pushes answered {"ok": false, "reason": "busy", "error": "another call on this held branch is still running; wait for its answer, then call again", "changed": "nothing"}; get_code_app afterwards showed head b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f "BakeryShop storefront, cart, checkout and confirmation" and get_code_hold squared savedFiles [] — the 504 push had been built and committed.
Cause: Confirmed: the bridge's ~60 s client timeout reports an engine push that finishes later as a platform failure, and the in-flight request makes retries answer busy instead of already_committed.
Regression: on a held code-app branch, push a change whose engine build takes longer than the bridge timeout, push the same change again — today the first raises HTTP 504 and the retry answers busy; after a fix the retry answers already_committed naming the new head.

### t5 · Publish the BakeryShop code app

Body:
Read BakeryShop with get_code_app and confirm manifest.mode is code and the head is the commit t4 pushed.
Confirm the storefront, cart, checkout and confirmation pages are in that head.
Publish BakeryShop with publish_code_app and a version note naming the online bakery shop with delivery.
Read the published version back with list_code_app_versions.
Report the published version id and the preview url the platform answers.

Proof: list_code_app_versions shows the published version of BakeryShop that publish_code_app just made.
Result IDs: {"entity":"app-99b4c544d0b6"}
Read back: BakeryShop app-99b4c544d0b6: get_code_app returned ok true, name "BakeryShop", interfaceRecord {"exists": true, "version": 2, "mode": "code", "security": "PUBLIC"}, defaultBranch "main", head {"sha": "b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f", "message": "BakeryShop storefront, cart, checkout and confirmation", "date": "2026-12-03T09:54:40Z"}, busy false
Read back: BakeryShop app-99b4c544d0b6: the checkout at app-99b4c544d0b6/main holds app/src/routes/Storefront.tsx, Cart.tsx, Checkout.tsx and Confirmation.tsx, and app/src/App.tsx routes them at "/", "/cart", "/checkout" and "/confirmation"; the checkout's newest commit is "engine b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f"
Read back: BakeryShop app-99b4c544d0b6: publish_code_app returned ok true, version "v1", commitHash "b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f", branch "main", deployed {"deployed": true, "commitHash": "b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f", "entityVersion": 4} with routes /login Login, /forgot-password Forgot Password, /update-password Update Password, / Storefront, /cart Cart, /checkout Checkout, /confirmation Confirmation
Read back: BakeryShop app-99b4c544d0b6: list_code_app_versions returned ok true, published[0] {"version": 1, "sha": "b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f", "note": "Online bakery shop with delivery: storefront, cart, checkout and confirmation pages.", "createdTime": 1796292022710, "live": true}
Read back: BakeryShop app-99b4c544d0b6: get_code_app after the publish returned head {"sha": "78ef7e9cd6976898f8df567f59ce50620e3a565c", "message": "publish v1", "date": "2026-12-03T10:00:23Z"} and deployment {"deployed": true, "commitHash": "b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f", "entityVersion": 4}, mode "code"
Unverified: preview url: publish_code_app's answer carried no preview field this run; the app's preview url is https://ai-factory.engineering.unifyapps.com/agent-api/preview/b/app-99b4c544d0b6/main/ as t4's read-back recorded it. A load of that url would settle it.
Note: Answer from the person: yes, publish BakeryShop (the accepted spec names it under Ready when; released without asking again).
Note: BakeryShop first publish added its own empty commit "publish v1" 78ef7e9cd6976898f8df567f59ce50620e3a565c on top of the published commit b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f; list_code_app_versions shows that commit as publishedAs [1], as the skill says is expected.
Note: handover: BakeryShop app-99b4c544d0b6 is live as published version v1 (version id 1, live true) built from commit b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f; preview https://ai-factory.engineering.unifyapps.com/agent-api/preview/b/app-99b4c544d0b6/main/, routes / (Storefront), /cart, /checkout, /confirmation plus /login, /forgot-password, /update-password; security PUBLIC.
Note: speed: ~70s and 5 tool calls (get_code_app, list_code_app_versions, get_branch_codebase, publish_code_app, list_code_app_versions + read-back get_code_app).

