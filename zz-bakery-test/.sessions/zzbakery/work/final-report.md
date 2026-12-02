# zz-bakery-test — online bakery shop with delivery (code app) — final report

Tenant: ai-factory.engineering.unifyapps.com
Solution: zz-bakery-test (e_6b103609331ccc395af067b0)
Plan: e_6b103a196169ec1174692b70 — status implemented, 6 of 6 tasks done, 0 failed.
Kind: code app (a React app whose source Code Builder keeps in git), from the person's own words ("using code"). The publish task was removed from the plan before it was started, on the person's instruction "Do not publish. Stop before task 7."

## What was built

| task | kind | entity | id | member | change |
|---|---|---|---|---|---|
| t1 | object | zz-bakery-test-product | obj_9q0wu | zz-headless-object-builder (692b70-fde-agent-1) | created |
| t2 | object | zz-bakery-test-order | obj_y8ho6 | zz-headless-object-builder (692b70-fde-agent-1) | created |
| t3 | object | zz-bakery-test-order-item | obj_sbl70 | zz-headless-object-builder (692b70-fde-agent-1) | created |
| t4 | record | zz-bakery-test-product (8 rows) | obj_9q0wu | zz-headless-object-builder (692b70-fde-agent-2) | created |
| t5 | code-app | zz-bakery-test-shop | app-c6c0537531b9 · commit f03e5a36b29d2779650f8e203eafee16f62ac910 | zz-headless-code-app-builder (692b70-code-app-agent-1) | created |
| t6 | code-app | zz-bakery-test-shop | app-c6c0537531b9 · commit 67435a457fc967cbaa718dfda11fecf1bc64ab09 | zz-headless-code-app-builder (692b70-code-app-agent-1) | updated |

Objects, read back live:
- zz-bakery-test-product obj_9q0wu — sku (string, primaryKey, searchable), name (string, nameField, searchable, sortable), category (single-select; codes bread, cake, pastry, cookie, beverage), description (textarea), imageUrl (string), price (number), available (boolean); required sku, name, category, price; index catalog_available_category_name SUCCESS.
- zz-bakery-test-order obj_y8ho6 — orderRef (string, primaryKey, nameField, searchable), customerName, phone, address, deliverySlot (single-select; asap, morning, afternoon, evening), status (single-select; placed, preparing, out_for_delivery, delivered, cancelled), subtotal, deliveryFee, total (number), notes (textarea), placedAt (integer, format date, dateFormat epoch); index status_recent SUCCESS.
- zz-bakery-test-order-item obj_sbl70 — orderRef (string), sku (string), productName (string, nameField), unitPrice, quantity, lineTotal (number); no lookup, so the checkout writes an order and its lines in one pass; index lines_by_order SUCCESS.

Catalog rows (t4, 8 rows, read back with get_records): sourdough-loaf, croissant, chocolate-cake, blueberry-muffin, baguette, oatmeal-cookie, cinnamon-roll, flat-white — each with its sku, name, category code, price and available value (cinnamon-roll available false). Picklist codes stored, never labels.

Code app zz-bakery-test-shop app-c6c0537531b9, branch main, not git-linked, busy false, deployment.deployed false:
- t5 commit f03e5a36b29d2779650f8e203eafee16f62ac910 "Catalog, product detail, cart and checkout" — app/src/routes/Catalog.tsx, ProductDetail.tsx, Cart.tsx, Checkout.tsx, OrderConfirmation.tsx, app/src/components/AppLayout.tsx, app/src/data/products.ts, orders.ts, types.ts, bindings.ts, index.ts, app/src/lib/store.ts, orderRef.ts, app/src/App.tsx, app/src/components/Money.tsx, app/bun.lock.
- Storage dataSources created (create_code_app_data_sources): fetch e_6b103ae46169ec11746939cd, fetchOne e_6b103ae46e722b2130299e2c, create e_6b103ae46e722b2130299e32, update e_6b103ae56e722b2130299e36, delete e_6b103ae5331ccc395af0afe3. The committed app/src/data/bindings.ts holds ENTITY {product: obj_9q0wu, order: obj_y8ho6, orderItem: obj_sbl70}.
- t6 commit 67435a457fc967cbaa718dfda11fecf1bc64ab09 "Add order confirmation and order lookup screens" — app/src/routes/OrderLookup.tsx added, app/src/routes/OrderConfirmation.tsx and app/src/App.tsx modified; routes /, /product/:sku, /cart, /checkout, /orders and /order/:orderRef.
- get_code_app_settings: version 1, name zz-bakery-test-shop, tags [], security panel {} (PRIVATE by default). No update was needed.
- Both commits passed the local build: tsc -b clean, vite build ok.

## Not done, by instruction
t7 (code-publish) was removed from the plan before it was saved and started, on the person's own words "Do not publish. Stop before task 7." Nothing was published; the app has no live version (deployment.deployed false). The publish remains available as a new, separately approved task.

## Unverified
- The catalog with products was not seen on screen. The engine-hosted preview of app-c6c0537531b9 answers HTTP 500 `[UAFetchError] forbidden application datasource ... /api/workflow/execute/node` for the app's own Storage fetch source on every load, so the catalog renders its error state. The same source answers cleanly through application-builder run_data_source (ok:true, total 7). The code app builder's own read: it is the platform's own preview refusing a dataSource before the app's first publish. The check that would settle it: publish the app (a new task) and load its link, or read the platform log for that execution id.
- The order lookup screen with an order found by its reference was not seen: no zz-bakery-test-order row exists (get_records total 0 on obj_y8ho6 and obj_sbl70) and no order could be placed, because the preview's dataSource call fails on every load. After a publish, place an order in the shop and look up its reference.
- The local dev server could not be looked at: the platform browser refuses localhost (net::ERR_BLOCKED_BY_CLIENT, "localhost is a private address") though the dev server itself answered HTTP 200.

## Problems hit this run
- Platform: the preview of a new code app refuses its own Storage dataSources with HTTP 500 forbidden application datasource before the app's first publish, while the same source runs clean through run_data_source. Reported by the code app builder as a bug record.
- Tool (mcp-bridge): the first push_code_patch of t5 lost its answer (Tenant MCP returned HTTP 504); the same input then answered "busy" ("another call on this held branch is still running") on a branch that session alone held, and a third call answered "already_committed" — the change had committed as f03e5a36. Reported as a bug record.
- Browser: localhost is blocked by browser policy, so a code app task cannot take the visual proof its own brief asks for without a publish. Reported as a feature record.
- Minor, from the seeding task: get_records takes `sort` as an object, not an array; the read-back was done without a sort (order is not part of the proof).

## Did members see the same files?
Yes. Every member read the batch file, the spec and the task list this session wrote under /sandbox/workspace/zz-bakery-test (specs/zz-bakery-test-online-bakery-shop-with-delivery-e_6b103a196e722b21302991a9.md, .sessions/zzbakery/batches/*.md), and both builders reported their read-backs against the same ids this session recorded. No member reported a missing or unreadable file.
