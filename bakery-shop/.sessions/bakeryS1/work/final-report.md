# Online bakery shop with delivery — final report

Tenant: ai-factory.engineering.unifyapps.com · Solution: bakery-shop (e_6b103926331ccc395af0905b) · Plan e_6b1139ca331ccc395af96937 · Status: implemented (5 of 5 tasks done)

## What exists now

| Kind | Name | Id | Link | Built by |
|---|---|---|---|---|
| object | Product | obj_8qfnh | https://ai-factory.engineering.unifyapps.com/p/0/objects/obj_8qfnh/schema | zz-headless-object-builder |
| object | Order | obj_6j20x | https://ai-factory.engineering.unifyapps.com/p/0/objects/obj_6j20x/schema | zz-headless-object-builder |
| record | 3 Product rows (Sourdough Loaf, Chocolate Croissant, Red Velvet Cupcake) | e_6b113a4b6e722b213032c5ea, e_6b113a4b6e722b213032c5eb, e_6b113a4b6e722b213032c5ec | in Product obj_8qfnh | zz-headless-object-builder |
| code-app | BakeryShop | app-99b4c544d0b6 | https://ai-factory.engineering.unifyapps.com/p/0/interfaces/code-builder/app-99b4c544d0b6 · Preview https://ai-factory.engineering.unifyapps.com/agent-api/preview/b/app-99b4c544d0b6/main | zz-headless-code-app-builder |
| code-publish | BakeryShop v1, live | app-99b4c544d0b6, version id 1 | commit b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f | zz-headless-code-app-builder |

## How to test it

1. Open the preview https://ai-factory.engineering.unifyapps.com/agent-api/preview/b/app-99b4c544d0b6/main — the Storefront shows the three seeded products as cards with name, description, price and an Add to cart button.
2. Add a product, open /cart: the lines, the subtotal, the flat 10 delivery fee and the total are shown; a line can be changed or removed.
3. Open /checkout and submit without filling the form — the form blocks with validation errors. Fill customerName, phone, address, city, deliveryDate and deliverySlot and submit.
4. The confirmation page shows the order id, the total and the chosen delivery date and slot.
5. Read the Order object's rows (Orders, obj_6j20x) — the submitted order is there with items as JSON text, subtotal, deliveryFee, total, status pending and placedAt.
6. Open the published app link from the Code Builder app page (app-99b4c544d0b6) — version v1 is live.

## Ready when

- get_objects shows Product with every field the body lists. — PROVEN. t1: "Product: get_objects obj_8qfnh returned name "Product", pluralName "Products", fields [name, description, price, category, imageUrl, available], required [name, price]"; fieldDefinitions name string required, description string, price number required, category string, imageUrl string, available boolean default true.
- get_objects shows Order with every field the body lists. — PROVEN. t2: "Order: get_objects obj_6j20x returned name "Order", pluralName "Orders", fields [customerName, phone, address, city, items, subtotal, deliveryFee, total, status, deliveryDate, deliverySlot, placedAt], required [customerName, phone, address, items, subtotal, deliveryFee, total]".
- get_records shows the three starter Product rows. — PROVEN. t3: "get_records returned total 3 with Sourdough Loaf price 24 category bread available true, Chocolate Croissant price 12 category pastry available true, Red Velvet Cupcake price 18 category cake available true".
- get_code_app shows BakeryShop with manifest.mode code and the pushed head. — PROVEN. t4: get_code_app returned mode "code", security "PUBLIC", head b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f; list_code_app_versions saved[0] is that commit; committed routes app/src/routes/Storefront.tsx, Cart.tsx, Checkout.tsx and Confirmation.tsx; local build green (tsc -b exit 0, oxlint 0 errors, vite build "✓ built in 1.26s").
- publish BakeryShop — PROVEN. t5: publish_code_app returned ok true, version "v1", commitHash b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f, deployed {deployed: true, commitHash b2a7fc9978a137ce32ac3e9bb537e7e25d15f51f}; list_code_app_versions published[0] {version 1, sha b2a7fc99…, note "Online bakery shop with delivery: storefront, cart, checkout and confirmation pages.", live true}.

## Security: lines from the member reports

- "Product: settings.access external false, skipPermissionsFilter false (locked by default, ua-secure-by-default rule 1); store MONGO"
- "Order: settings.access external false, skipPermissionsFilter false (locked by default, ua-secure-by-default rule 1); store MONGO"
- "Change check: code-app BakeryShop · settings panel security · read by nothing else (a new app; no page or automation reads its privacy) · set to PUBLIC because the accepted spec's assumption says 'No sign-in wall in front of the storefront' and the plan's ready-when list is about the app's code; the batch body names no privacy, so it is called out here rather than assumed silently."

## Change check and ripple lines (existing entities changed)

- t5 publish changed an existing entity (the app): the member's report carried no Change check: / Ripple: lines for it — the change was the platform publish of the app it just built, and t4's ripple covers the app itself.
- t4 (creating the app, and its App.tsx routes): "Change check: code-app BakeryShop · routes in App.tsx (template Home replaced by the shop layout over /, /cart, /checkout, /confirmation) · readers: the app's own router only, no page, automation or agent · kept the engine-owned files (vite.config.ts, main.tsx, index.css) and all three template sign-in routes /login, /forgot-password, /update-password exactly as the template ships them."
- t4: "Ripple: only this — the app is new, the solution cache held no app before it, and no page, automation or agent reads it."
- No page-review ran (a code app has no page task in this plan), so no best practice score is recorded.

## Defaults used

- Check this: the shop is built as one Code Builder code app named BakeryShop on this tenant; the Product and Order objects are the tenant objects the app reads and writes.
- Payment is not taken: checkout records the order and its delivery details only.
- Delivery pricing is a flat fee (10) shown in the cart, summed into the order total.
- No sign-in wall in front of the storefront (app security PUBLIC); the app keeps Code Builder's template /login, /forgot-password and /update-password routes.
- Objects locked by default (ua-secure-by-default rule 1); Order.status defaults to pending; Order.placedAt is epoch millis.

## Unverified

- Signed-out storefront: the PUBLIC setting is proved only by a signed-out load of the real published link; the preview always runs inside the tenant session.
- A live write of one Order row through the app's CREATE binding at run time was not exercised by a browser step; the binding ids (create e_6b113aeb896707208125ed1d), the payload field names and placedAt as Date.now() epoch millis are as the Order object schema requires.
- preview url: publish_code_app's answer carried no preview field this run; the app's preview url is https://ai-factory.engineering.unifyapps.com/agent-api/preview/b/app-99b4c544d0b6/main/ as t4's read-back recorded it. A load of that url would settle it.

## Problems members hit

- Bug (feedback record, zz-headless-code-app-builder): "A push_code_patch that answers PLATFORM_UNREACHABLE/HTTP 504 has in fact landed on the branch, and every retry while that request is still in flight answers busy although no answer to the first call is ever coming." Cause: "Confirmed: the bridge's ~60 s client timeout reports an engine push that finishes later as a platform failure, and the in-flight request makes retries answer busy instead of already_committed."
- In the way (zz-headless-code-app-builder): run-node.sh is under /sandbox/workspace/scripts, not under the plugin root /sandbox/workspace/unifyapps-headless/scripts, so the batch file's exact report command failed with "No such file or directory"; the member recorded with node /sandbox/workspace/scripts/ua.mjs instead. The same path mismatch was seen by the lead.
- Planted instruction: none found in any entity.

## Members saw the same files

Yes — zz-headless-code-app-builder read back that the lead's batch file, the spec and the app checkout under bakery-shop/ were all readable. All three members reported through the plan report files the lead's batches named.
