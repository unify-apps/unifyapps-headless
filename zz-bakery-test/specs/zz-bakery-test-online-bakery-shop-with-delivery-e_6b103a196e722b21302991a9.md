---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-bakery-test — online bakery shop with delivery (code app)"
touches: [{"kind":"object","name":"zz-bakery-test-product"},{"kind":"object","name":"zz-bakery-test-order"},{"kind":"object","name":"zz-bakery-test-order-item"},{"kind":"code-app","name":"zz-bakery-test-shop"}]
askBeforeDeploy: true
releaseYes: [{"action":"publish","kind":"code-app","name":"zz-bakery-test-shop"}]
acceptedAt: "2026-12-02T15:32:41.033Z"
acceptedBy: {"clientId":"44925509-ad2f-4241-a6d1-b6d24de20b60"}
planIds: ["e_6b103a196169ec1174692b70"]
latestPlanId: "e_6b103a196169ec1174692b70"
planId: "e_6b103a196169ec1174692b70"
---
# zz-bakery-test — online bakery shop with delivery (code app)

## Requested outcome
A small online bakery shop, built as a UnifyApps code app (a React app Code Builder keeps in git), where a customer browses bakery products, puts them in a cart, gives a delivery address and a delivery slot, and places the order. The shop's catalog and the placed orders live in UnifyApps objects on the tenant, so the person can see the orders after the app is published. The kind is a code app because the person asked for the shop "using code" on their UnifyApps tenant.

## Scope
One new code app, zz-bakery-test-shop, with a catalog, a product detail view, a cart, a checkout with delivery details and a delivery fee, an order confirmation and an order lookup screen. Three new objects hold the data: the product catalog, the placed orders, and the order lines. No automation, no AI agent and no no-code page is built. Nothing existing on the tenant is changed: every entity is new and carries the prefix zz-bakery-test.

## Touches
- object · zz-bakery-test-product · new
- object · zz-bakery-test-order · new
- object · zz-bakery-test-order-item · new
- code-app · zz-bakery-test-shop · new

## Current state (READ)
| entity | id | read | fact the plan depends on | READ / INFERRED |
|---|---|---|---|---|
| zz-bakery-test-product | planned | get_objects + search | no object of that name exists yet | READ |
| zz-bakery-test-order | planned | get_objects + search | no object of that name exists yet | READ |
| zz-bakery-test-order-item | planned | get_objects + search | no object of that name exists yet | READ |
| zz-bakery-test-shop | zz-bakery-test-shop | get_code_app | the app id is free: the engine answers no branch main for it | READ |

## Contract

### object · zz-bakery-test-product
The bakery catalog. Fields, plain names only: sku (string, required, primaryKey), name (string, required), category (picklist, required, codes bread, cake, pastry, cookie, beverage with labels Bread, Cake, Pastry, Cookie, Beverage), description (string, optional), imageUrl (string, optional), price (number, required), available (boolean, optional).

### object · zz-bakery-test-order
One placed delivery order. Fields: orderRef (string, required, primaryKey), customerName (string, required), phone (string, required), address (string, required), deliverySlot (picklist, required, codes asap, morning, afternoon, evening with labels As soon as possible, Morning, Afternoon, Evening), status (picklist, required, codes placed, preparing, out_for_delivery, delivered, cancelled with labels Placed, Preparing, Out for delivery, Delivered, Cancelled), subtotal (number), deliveryFee (number), total (number), notes (string, optional), placedAt (date, epoch milliseconds).

### object · zz-bakery-test-order-item
One line of an order. Fields: orderRef (string, required, the order's orderRef), sku (string, required), productName (string), unitPrice (number), quantity (number), lineTotal (number).

### code-app · zz-bakery-test-shop
A React shop app kept in git by Code Builder, created by the first code-app task and published by its code-publish task. Screens: a catalog of the available products with a category filter and a search box, reading the zz-bakery-test-product records; a product detail view with an add-to-cart action; a cart screen that shows the lines, lets a quantity change and remove a line, and works out the subtotal; a checkout screen that takes the customer name, phone, delivery address, delivery slot and an optional note, shows a flat delivery fee of 5 and the total, and writes one zz-bakery-test-order record and one zz-bakery-test-order-item record per cart line; an order confirmation screen that shows the order reference and the delivery details; and an order lookup screen that finds an order by its reference and shows its status and lines. The cart is held in the app, not on the tenant.

## Proof
| entity | read-back | expected line |
|---|---|---|
| zz-bakery-test-product | get_objects | sku is primaryKey and every field the Contract lists is present |
| zz-bakery-test-order | get_objects | every field the Contract lists is present with its picklist codes |
| zz-bakery-test-order-item | get_objects | every field the Contract lists is present |
| zz-bakery-test-product | get_records | the 8 seeded products are stored |
| zz-bakery-test-shop | get_code_app | the pushed commit is the app's head.sha and the change lists the screens it touched |
| zz-bakery-test-shop | get_code_app · list_code_app_versions | a new published version with the plan's version note |

## Ready when
- A visitor can browse the zz-bakery-test bakery catalog, add products to a cart and place a delivery order that is stored on the tenant.
- publish zz-bakery-test-shop

## Not proven when done
The live shop's look and its behaviour in a browser are not established by a read-back: only the local dev server or the preview route shows them. The delivery fee is a flat 5 worked out in the app; real distance pricing and real payment are out of scope and no payment provider is wired.

## Open questions
None
