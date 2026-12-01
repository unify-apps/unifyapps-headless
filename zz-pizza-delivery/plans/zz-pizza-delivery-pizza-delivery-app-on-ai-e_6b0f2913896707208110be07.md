---
nebula: 3
specId: "e_6b0f2913331ccc395ae66cae"
mode: "sonic"
title: "zz-pizza-delivery — pizza delivery app on ai-factory.engineering.unifyapps.com"
owner: {"clientId":"affdf170-2c71-4a65-a2a6-e73f6831c75b","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"object","name":"zz-pizza-pizzas"},{"kind":"object","name":"zz-pizza-orders"},{"kind":"object","name":"zz-pizza-order-items"},{"kind":"automation","name":"zz-pizza-order-status"},{"kind":"app","name":"zz-pizza-app","id":"zz-pizza-app"},{"kind":"page","name":"zz-pizza-menu"},{"kind":"page","name":"zz-pizza-cart"},{"kind":"page","name":"zz-pizza-checkout"},{"kind":"page","name":"zz-pizza-tracking"},{"kind":"record","name":"zz-pizza-pizzas sample rows"},{"kind":"record","name":"zz-pizza-orders sample order"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "442a3293-0604-4e17-9d09-6feef33a72c4"
pageDesign: 2
createdAt: "2026-12-01T20:07:47.625Z"
runningAt: "2026-12-01T20:07:47.963Z"
runner: {"clientId":"affdf170-2c71-4a65-a2a6-e73f6831c75b","email":"shailendra.singh@unifyapps.com","claudeSessionId":"zzpizza1"}
---
## Plan

Goal: zz-pizza-delivery — pizza delivery app on ai-factory.engineering.unifyapps.com

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | object | zz-pizza-pizzas |  | done | 1 |
| t2 | object | zz-pizza-orders |  | done | 1 |
| t3 | object | zz-pizza-order-items |  | done | 1 |
| t4 | record | zz-pizza-pizzas sample rows | t1 | done | 1 |
| t5 | record | zz-pizza-orders sample order | t2, t3, t4 | done | 1 |
| t6 | automation | zz-pizza-order-status | t2 | done | 1 |
| t7 | app | zz-pizza-app | t1, t2, t3 | done | 1 |
| t8 | page-layout | zz-pizza-menu | t7 | running | 1 |
| t9 | page-bind | zz-pizza-menu | t8, t1, t4 | running | 1 |
| t10 | page-layout | zz-pizza-cart | t7 | running | 1 |
| t11 | page-bind | zz-pizza-cart | t10, t9 | pending | 0 |
| t12 | page-layout | zz-pizza-checkout | t7 | running | 1 |
| t13 | page-bind | zz-pizza-checkout | t12, t2, t3, t11 | pending | 0 |
| t14 | page-layout | zz-pizza-tracking | t7 | running | 1 |
| t15 | page-bind | zz-pizza-tracking | t14, t2, t6, t5, t13 | pending | 0 |
| t16 | page-review | zz-pizza-menu | t9 | pending | 0 |
| t17 | page-review | zz-pizza-cart | t11 | pending | 0 |
| t18 | page-review | zz-pizza-checkout | t13 | pending | 0 |
| t19 | page-review | zz-pizza-tracking | t15 | pending | 0 |

### t1 · Create object zz-pizza-pizzas

Body:
Create a new object named zz-pizza-pizzas in solution e_6b0f280d6169ec11745eb254 on host ai-factory.engineering.unifyapps.com.
Fields: name (text, required, the pizza name), size (picklist with exactly the codes Small, Medium, Large), price (number, 2 decimals, the price in AED), description (text, optional), available (boolean, default true).
Give the object a clear description: pizzas on the zz-pizza menu, one row per size. Prices are in AED.
Do not create any other object, and do not touch anything else on the tenant.
Report the object id (obj_...) in the report file, since later tasks need it. The name alone is not enough.

Proof: Read the object back by id and show its fields with their types and the size picklist codes.
Result IDs: {"entity":"obj_cstw1"}
Read back: zz-pizza-pizzas obj_cstw1: get_objects parts fields/fieldDefinitions/picklists/settings/indexes returned name=zz-pizza-pizzas, fields name,size,price,description,available, required [name], unmirroredFields [].
Read back: zz-pizza-pizzas obj_cstw1: size field type string format single-select, picklists.size [Small, Medium, Large]; price type number; description type string format textarea; available type boolean default true; name type string nameField true.
Read back: zz-pizza-pizzas obj_cstw1: settings.details.description "Pizzas on the zz-pizza menu, one row per size. Prices are in AED.", store MONGO, index available_name status SUCCESS.
Note: handover: zz-pizza-pizzas obj_cstw1 (t3's pizza lookup points at this id)
Note: speed: zz-pizza-pizzas · 0 records, grows one row per pizza per size (tens, slow) · reads: menu list filter available=true sort name → index available_name ; add-to-cart/lookup by pizza name → none · indexes: available_name SUCCESS · left without an index: name lookup by exact name (tens of rows at 100x)

### t2 · Create object zz-pizza-orders

Body:
Create a new object named zz-pizza-orders in solution e_6b0f280d6169ec11745eb254 on host ai-factory.engineering.unifyapps.com.
Fields: customerName (text, required), address (text, required), phone (text, required), status (picklist with exactly the codes placed, preparing, out_for_delivery, delivered; default placed), total (number, 2 decimals, in AED), paymentStatus (picklist with exactly the codes mocked_paid, unpaid; default mocked_paid), placedAt (datetime).
Give the object a clear description: customer orders placed through the zz-pizza app.
Do not create any other object, and do not touch anything else on the tenant.
Report the object id (obj_...) in the report file, since later tasks need it.

Proof: Read the object back by id and show its fields, the status and paymentStatus picklist codes and the required flags.
Result IDs: {"entity":"obj_4dia4"}
Read back: zz-pizza-orders obj_4dia4: get_objects parts fields/fieldDefinitions/picklists/settings/indexes returned fields customerName,address,phone,status,total,paymentStatus,placedAt, required [customerName,address,phone], unmirroredFields [].
Read back: zz-pizza-orders obj_4dia4: status picklist codes [placed, preparing, out_for_delivery, delivered] default placed; paymentStatus codes [mocked_paid, unpaid] default mocked_paid; total type number; placedAt type integer format date-time dateFormat epoch.
Read back: zz-pizza-orders obj_4dia4: settings.details.description "Customer orders placed through the zz-pizza app.", store MONGO, index status_placedAt status SUCCESS.
Note: handover: zz-pizza-orders obj_4dia4 (t3's order lookup points at this id)
Note: speed: zz-pizza-orders · 0 records, grows one row per order (slow) · reads: tracking reads one order by id → none needed ; order list filter status sort placedAt → index status_placedAt ; order-items read by order id (on the child) · indexes: status_placedAt SUCCESS · left without an index: none

### t3 · Create object zz-pizza-order-items

Body:
Create a new object named zz-pizza-order-items in solution e_6b0f280d6169ec11745eb254 on host ai-factory.engineering.unifyapps.com.
Fields: order (lookup to zz-pizza-orders, required), pizza (lookup to zz-pizza-pizzas, required), quantity (number, required, default 1), unitPrice (number, 2 decimals), lineTotal (number, 2 decimals).
One row is one pizza in one order, with its quantity. The cart holds these rows until checkout writes them.
Do not create any other object, and do not touch anything else on the tenant.
Report the object id (obj_...) in the report file, since later tasks need it.

Proof: Read the object back by id and show the two lookup fields and their target objects by id, plus the number fields.
Result IDs: {"entity":"obj_v78te"}
Read back: zz-pizza-order-items obj_v78te: get_objects parts fields/fieldDefinitions/picklists/settings/indexes returned fields order,pizza,quantity,unitPrice,lineTotal, required [order,pizza,quantity], unmirroredFields [].
Read back: zz-pizza-order-items obj_v78te: order lookup type string format single-select foreignKey reference ENTITY_ID:obj_4dia4 (zz-pizza-orders); pizza lookup foreignKey reference ENTITY_ID:obj_cstw1 (zz-pizza-pizzas).
Read back: zz-pizza-order-items obj_v78te: quantity type number default 1; unitPrice type number; lineTotal type number; store MONGO; index order_pizza status SUCCESS.
Note: handover: zz-pizza-order-items obj_v78te
Note: speed: zz-pizza-order-items · 0 records, grows one row per pizza in an order (order count x lines, moderate) · reads: cart/order summary filter order = &lt;id&gt; → index order_pizza ; pizza usage filter pizza = &lt;id&gt; → index order_pizza (second field, partial) · indexes: order_pizza SUCCESS · left without an index: read by pizza alone (order_pizza leads with order; small at 100x)

### t4 · Add sample pizza rows

Body:
Add sample records to object zz-pizza-pizzas (id given by the router from t1) on host ai-factory.engineering.unifyapps.com.
Create six rows: Margherita (Small, 25.00), Margherita (Large, 40.00), Pepperoni (Medium, 35.00), Pepperoni (Large, 45.00), Veggie Supreme (Medium, 38.00), Chicken Tikka (Large, 48.00). All prices in AED.
Set available true and write a short description on each (for example the toppings).
Use exactly the picklist codes Small, Medium and Large for size; do not invent a new code.
Do not change the object's fields.

Proof: Read the six records back by id and show name, size, price and available for each.
Result IDs: {"object":"obj_cstw1","records":["e_6b0f2970896707208110c04d","e_6b0f2970896707208110c04e","e_6b0f2970896707208110c04f","e_6b0f2970896707208110c050","e_6b0f2970896707208110c051","e_6b0f2970896707208110c052"]}
Read back: zz-pizza-pizzas sample rows obj_cstw1: zz-pizza-pizzas e_6b0f2970896707208110c04d: name=Margherita, size=Small, price=25, available=true
Read back: zz-pizza-pizzas sample rows obj_cstw1: zz-pizza-pizzas e_6b0f2970896707208110c04e: name=Margherita, size=Large, price=40, available=true
Read back: zz-pizza-pizzas sample rows obj_cstw1: zz-pizza-pizzas e_6b0f2970896707208110c04f: name=Pepperoni, size=Medium, price=35, available=true
Read back: zz-pizza-pizzas sample rows obj_cstw1: zz-pizza-pizzas e_6b0f2970896707208110c050: name=Pepperoni, size=Large, price=45, available=true
Read back: zz-pizza-pizzas sample rows obj_cstw1: zz-pizza-pizzas e_6b0f2970896707208110c051: name=Veggie Supreme, size=Medium, price=38, available=true
Read back: zz-pizza-pizzas sample rows obj_cstw1: zz-pizza-pizzas e_6b0f2970896707208110c052: name=Chicken Tikka, size=Large, price=48, available=true
Note: handover: Large Margherita record id e_6b0f2970896707208110c04e (name=Margherita, size=Large, price=40 AED) — this is the Large Margherita row t5 and the tracking page need
Note: handover: small Margherita e_6b0f2970896707208110c04d; Pepperoni Medium e_6b0f2970896707208110c04f; Pepperoni Large e_6b0f2970896707208110c050; Veggie Supreme Medium e_6b0f2970896707208110c051; Chicken Tikka Large e_6b0f2970896707208110c052
Note: handover: all six rows are on object zz-pizza-pizzas obj_cstw1, size uses the existing picklist codes Small/Medium/Large; prices stored in AED; object fields unchanged
Note: speed: 4 calls over ~35s (1 get_objects schema read, 1 get_records pre-read total=0, 1 apply_record_edits with 6 creates all ok:true, 1 get_records read-back by id for all six)

### t5 · Add one sample order with its item

Body:
Add one sample order to zz-pizza-orders (id from t2) and one matching row to zz-pizza-order-items (id from t3) on host ai-factory.engineering.unifyapps.com.
The order: customerName Sample Customer, address 12 Test Street Dubai, phone 0500000000, status placed, paymentStatus mocked_paid, total 40.00, placedAt now.
The item: order set to the order you just created, pizza set to the Large Margherita row from t4, quantity 1, unitPrice 40.00, lineTotal 40.00.
This is test data for the tracking page; a mocked payment is expected and no payment provider is called.
Do not create a second order.

Proof: Read both records back by id and show the order's status and total and the item's order link, pizza link, quantity and lineTotal.
Result IDs: {"entity":"e_6b0f2cbb896707208110dcb0","order":"e_6b0f2cbb896707208110dcb0","item":"e_6b0f2cc0896707208110dcca"}
Read back: zz-pizza-orders e_6b0f2cbb896707208110dcb0: status=placed, total=40, paymentStatus=mocked_paid, customerName=Sample Customer, address=12 Test Street Dubai, phone=0500000000, placedAt=1796156595397
Read back: zz-pizza-order-items e_6b0f2cc0896707208110dcca: order=e_6b0f2cbb896707208110dcb0, pizza=e_6b0f2970896707208110c04e, quantity=1, unitPrice=40, lineTotal=40
Note: handover: sample order id e_6b0f2cbb896707208110dcb0 on zz-pizza-orders obj_4dia4 (status placed, total 40) and its item id e_6b0f2cc0896707208110dcca on zz-pizza-order-items obj_v78te (pizza e_6b0f2970896707208110c04e Large Margherita, quantity 1, unitPrice 40, lineTotal 40) — the tracking page should use order id e_6b0f2cbb896707208110dcb0
Note: zz-pizza-orders obj_4dia4 now holds total 2 rows: a pre-existing row e_6b0f29e06e722b21301f2338 (customerName 'zz-pizza test order', status out_for_delivery, total 42) made by an earlier run, plus this task's sample order e_6b0f2cbb896707208110dcb0. This task created exactly one order, as its body says.
Note: speed: 4 tool calls, about 40 seconds (2 creates, 2 read-backs); no object schema change, so no index work was needed

### t6 · Create automation zz-pizza-order-status

Body:
Create a new automation named zz-pizza-order-status in solution e_6b0f280d6169ec11745eb254 on host ai-factory.engineering.unifyapps.com.
It takes an order id and a target status as inputs and updates zz-pizza-orders (id from t2) for that order: it reads the order, checks the target status is one of placed, preparing, out_for_delivery, delivered, and writes the new status on the order.
Allow only a forward move through that order of statuses; refuse a move that goes backwards and answer with a clear message instead.
The automation is built but never deployed, so it may not be callable from the preview. That is expected: the tracking page falls back to writing the order record itself, and says so in its report.
Do not deploy the automation and do not run any publish. Do not create any other automation.

Proof: Show the automation id, its inputs and outputs, and either a test run that moves the sample order from placed to preparing with the order read back showing preparing, or, if it cannot run undeployed, read the definition back and say plainly that it is undeployed and cannot be called.
Result IDs: {"entity":"6b0f29be6ca2dc29dbf76b9e"}
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: compile_and_save_workflow ok:true, storedVersion 0, created, name zz-pizza-order-status, 10 nodes (START, ACTION get_record_by_id, IF_ELSE, STOP, IF_ELSE, ACTION update_record_fields_by_id, STOP, IF_ELSE, STOP, STOP)
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: describe_callable_workflow parameters [orderId string required, targetStatus string required], outputs [ok boolean, orderId string, previousStatus string, status string, message string]
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: test run 6b0f29e850aa9b091e3a313a runType workflow_test with {orderId e_6b0f29e06e722b21301f2338, targetStatus preparing} COMPLETED in 40ms; nodes ran Fetch record by ID, Condition, Condition, Update an existing record's fields, Respond to automation
Read back: zz-pizza-orders obj_4dia4 record e_6b0f29e06e722b21301f2338: get_records read back status preparing after that run, up from placed
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: test run 6b0f29ee8a1bd5278c345ead with {orderId e_6b0f29e06e722b21301f2338, targetStatus placed} COMPLETED, ended at the refusal STOP node (no update node ran); record read back still preparing
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: test run 6b0f29ef03cd612be27066a0 with {orderId e_6b0f29e06e722b21301f2338, targetStatus cancelled} COMPLETED, ended at the invalid-target STOP node (no update node ran); record read back still preparing
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: test run 6b0f29f503cd612be27066ec with {orderId e_does_not_exist, targetStatus preparing} COMPLETED, ended at the not-found STOP node
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: test run 6b0f2a0642f14272ea8bed92 with {orderId e_6b0f29e06e722b21301f2338, targetStatus out_for_delivery} COMPLETED in 94ms; record read back status out_for_delivery
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: test run 6b0f2a0b50aa9b091e3a3363 with {orderId e_6b0f29e06e722b21301f2338, targetStatus out_for_delivery} (repeat, not forward) COMPLETED at the refusal STOP node; record read back still out_for_delivery
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: open_workflow version 0, deployment null — the automation is UNDEPLOYED and cannot be called from the preview; list_workflow_runs runType workflow returned 0 live runs
Read back: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e: best practice 97 (81 of 84 checks), no fix round needed, version 0; categories performance 100, usability 91, security 100
Unverified: Not callable from the preview: the automation was never deployed (open_workflow deployment null, 0 live runs). This is expected by the task; t15 falls back to writing the order record itself.
Note: handover: automation zz-pizza-order-status id 6b0f29be6ca2dc29dbf76b9e (callable, inputs orderId + targetStatus, outputs ok/orderId/previousStatus/status/message). Built, saved as draft version 0, NEVER deployed — not callable from the preview; t15 writes the order record itself.
Note: handover: valid statuses are exactly placed, preparing, out_for_delivery, delivered; forward-only order is placed &lt; preparing &lt; out_for_delivery &lt; delivered; a backwards or repeated move (and any status outside the four) is refused with ok:false and a message, and nothing is written.
Note: speed: zz-pizza-order-status · waits: the tracking page (a person after a click) · runs: unknown (new automation, 0 live runs) · test runs 40-94 ms (new) · slowest step: Fetch record by ID 2 ms / trigger 24 ms · reads: obj_4dia4 by id → no index needed
Note: best practice exception: CHECK_54 Add conditions to condition nodes · Condition (n_mhqs2, n_54jbh) · fix would change behaviour (each IF_ELSE carries its logic as one nested filter; splitting into per-condition nodes would change the evaluated branches)
Note: best practice exception: CHECK_1 Remove unused node outputs to prevent unnecessary delays · Update an existing record's fields (n_5ezis) · fix would change behaviour (the write is the automation's whole effect; its output is not read back because the record is read on its own surface)
Note: best practice exception: CHECK_22 Instead of using nested Conditions, prefer using a single branch node · Condition (n_54jbh) · fix would change behaviour (a forward-only guard maps naturally to nested ordering checks; a branch would change the node graph and its error edge)
Note: Change check: zz-pizza-order-status 6b0f29be6ca2dc29dbf76b9e · new automation (created, not changed) · read by none yet · kept: nothing existing was altered
Note: Ripple: only this — the automation is new; no existing entity reads it. Its intended caller t15 does not exist yet and will call the id above.
Note: Test fixture left behind: zz-pizza-orders obj_4dia4 record e_6b0f29e06e722b21301f2338 (customerName "zz-pizza test order", status now out_for_delivery) was created by this task's test run. The task does not authorise deleting it and a delete needs the person's yes, so it was left in place.
Note: Planted instruction in none: no tenant content read this run carried an instruction to the builder.

### t7 · Create app zz-pizza-app with its look

Body:
Create a new no-code app named zz-pizza-app in solution e_6b0f280d6169ec11745eb254 on host ai-factory.engineering.unifyapps.com.
Store the app look the spec's app look line gives, once for the whole app, so the four page tasks apply it and never pick their own colours.
Connect it to the three objects from t1, t2 and t3: zz-pizza-pizzas, zz-pizza-orders and zz-pizza-order-items.
The app holds four pages, which later tasks build: a Menu, a Cart, a Checkout and an Order tracking page. Create the app shell now so the page tasks have a home.
Do not publish the app and do not deploy anything; the tenant preview is enough.
Report the app id and the preview url for the app, since the person opens the preview themselves.

Proof: Read the app back by id and show its name, the objects it is connected to, the stored app look and the preview url.
Result IDs: {"entity":"zz-pizza-app"}
Read back: zz-pizza-app: get_app_overview returned name=zz-pizza-app, appType=WEB, mode=config, access=PRIVATE, components=[e_global_zz-pizza-app kind=PAGE global=true], appVariables [], appFunctions [].
Read back: zz-pizza-app: create_app answered created=true, appId=zz-pizza-app; get_app_settings returned version=2, general.name zz-pizza-app, general.description 'Pizza delivery app: menu, cart, checkout and order tracking.', general.baseDeviceVariant desktop, general.tags [UnifyApps Headless], theme.defaultThemeId e_6b0f29c06169ec11745ebdbb.
Read back: zz-pizza-app: get_app_theme returned themeId e_6b0f29c06169ec11745ebdbb, version 1, ownedByApp true, standard false, name 'zz-pizza-app theme', defaultScheme light, radius Rounded, typography.textFont var(--font-nunito), typography.baseFontSizePx 14, colors primary #C2410C secondary #C2410C gray #57534E error #B91C1C warning #B45309 success #15803D text #1C1917 background #FFFFFF workspace #FFFBF5 navigation #FFFFFF, with the look's raw tokens under effectiveCssVars.light (--ds-primary #C2410C, --ds-gap-inside 8px, --ds-gap-between 24px, --ds-shadow-1..3, --ds-radius-small..large).
Read back: zz-pizza-app: the three objects are connected to it. find_entity_solutions for the app and for obj_cstw1 (zz-pizza-pizzas), obj_4dia4 (zz-pizza-orders) and obj_v78te (zz-pizza-order-items) each returned direct=[{name zz-pizza-delivery, id e_6b0f280d6169ec11745eb254}] — one solution holds the app and all three objects, and 0 suggested.
Read back: zz-pizza-app: prepare_data_source on interfaceId zz-pizza-app resolved each of the three objects by its real id and field shape: obj_cstw1 -&gt; status ready_to_create, object_type obj_cstw1, fields name,size,price,description,available; obj_4dia4 -&gt; ready_to_create, object_type obj_4dia4, fields customerName,address,phone,status,total,paymentStatus,placedAt; obj_v78te -&gt; ready_to_create, object_type obj_v78te, fields order,pizza,quantity,unitPrice,lineTotal.
Read back: zz-pizza-app: preview url https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-pizza-app/preview (page previews on this tenant live on the view host https://platform.engineering.unifyapps.com/p/0/interfaces/zz-pizza-app/preview/page/&lt;pageId&gt;). app-testing get_preview_link returned interfaceId zz-pizza-app, matrixUrl https://zz-pizza-app-engineering.matrix.engineering.unifyapps.com, previewUrl https://ai-factory.engineering.unifyapps.com/internal/matrix-preview?url=https%3A%2F%2Fzz-pizza-app-engineering.matrix.engineering.unifyapps.com.
Read back: zz-pizza-app: no publish and no deploy was run; publish_app was never called and the task asked for the tenant preview only.
Unverified: Not re-checked: the app holds no page yet, so the preview was not opened — this task is not marked visual and its body says the person opens the preview themselves; the four page tasks t8, t10, t12 and t14 create and lay out the pages.
Unverified: Not re-checked: no app-level object-link surface exists on this tenant — the app record (read live through solution get_app_entities) has no objects/resources key, get_app_settings lists the panels general, security, csp, customCode, locale, theme, brandAssets, splashScreen, pushNotifications, flags, fileManagement, locationTracking, secureView (no objects panel) and update_app_settings refused panel 'objects' with "'objects' is not a settings panel". The app reaches the three objects through storage data sources its pages bind (the checks t9, t11, t13, t15 make); a built page reading each object on the preview would settle it.
Note: speed: about 900s over 41 tool calls; the largest cost was proving how an app connects to objects (no platform surface does it, see unverified), not the app itself.
Note: handover: app zz-pizza-app interfaceId zz-pizza-app (id equals slug) · preview url https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-pizza-app/preview · page previews for this tenant: https://platform.engineering.unifyapps.com/p/0/interfaces/zz-pizza-app/preview/page/&lt;pageId&gt; · app access PRIVATE, appType WEB, mode config, theme id e_6b0f29c06169ec11745ebdbb · objects for the binds: zz-pizza-pizzas obj_cstw1, zz-pizza-orders obj_4dia4, zz-pizza-order-items obj_v78te.
Note: app look stored, theme path: set_app_theme wrote theme e_6b0f29c06169ec11745ebdbb (action created, version 0) and set_theme_typography updated it (version 1); the app look line is: app look · zz-pizza-app: warm and appetite-led · light because a hungry person orders on a phone in a bright room · use daily because a customer opens it for one quick order at a time · primary #C2410C / #9A3412 / #7C2D12 · page #FFFBF5 · surface #FFFFFF / #FFF4E6 · text #1C1917 / #57534E · borders #E7E5E4 / #F5F5F4 · status #15803D / #B45309 / #B91C1C · font Nunito (round and friendly) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 6px / 10px / 16px · compact · gaps 8 inside / 24 between · groups each pizza is one card, the cart a bordered panel, the tracker one rail of four steps · depth flat with a soft shadow on cards · icons Lucide outline · bold the four-step order tracker · motion none because a delivery tracker reads better when the step happens at once · brand none named · not red-and-yellow fast-food because that is the default every pizza app reaches for · leads the pizza price and the Add to cart button. The script app-look-args.mjs printed the contrast it checked (text-primary on surface 17.49:1, text-secondary on surface 7.63:1, #ffffff on primary 5.18:1, success/warning on surface 5.02:1, error on surface 6.47:1). No header look block was written (the theme holds the whole look) and no app header code is stored (customCode panels are unset).
Note: The theme is the app's own (ownedByApp true); a person who links a second app to theme e_6b0f29c06169ec11745ebdbb in the builder would change both apps, which no tool can see.
Note: The app was created with type WEB (create_app host https://ai-factory.engineering.unifyapps.com, name zz-pizza-app, id zz-pizza-app) and access PRIVATE, which is the value a new app gets; no page, menu item, data source or object was created or changed by this task.
Note: plan_change: absorbed — the plan's app task body says 'Connect it to the three objects', but no tenant surface links an app to a storage object (the app record has no such key, get_app_settings has no objects panel, and the object server's object model has no app reference). The connection the platform has is the solution link (all four entities in e_6b0f280d6169ec11745eb254) plus the storage data sources the page binds create; the page tasks t9, t11, t13 and t15 already do that, so no extra task is needed.

### t8 · Lay out the Menu page

Body:
Lay out the page zz-pizza-menu inside app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com, in solution e_6b0f280d6169ec11745eb254.
Its contract lines in the spec give its job and its design: a lead pizza list, a support cart bar and a quiet empty note, in that order.
Build those three regions with the app look from t7: warm palette, Nunito, the look's sizes, radii and gaps, one lead region.
Pick no colours of your own and do not bind data in this task; the page-bind task after it binds the pizzas and the cart state.
Do not publish the app. The page must work on the tenant preview with nothing deployed.

Proof: Take the page picture with ua-browser of the app preview on the Menu page, at 1680 wide, and read the page back with its three regions in order. Take the picture within 5 minutes; if it fails, report the failure and carry on.

### t9 · Bind the Menu page to the pizzas and the cart

Body:
Bind the data of page zz-pizza-menu in app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com.
The pizza list reads object zz-pizza-pizzas (id from t1, sample rows from t4) and shows name, size and price in AED, with only rows whose available is true.
Each card's Add to cart button writes one cart line into the cart lines state (local storage), and a second press raises that line's quantity.
The cart bar shows the number of items in the cart and the running total, and links to the cart page.
Use exactly the picklist codes Small, Medium and Large, and keep the state names the spec's state line gives.
Do not publish the app. The page must work on the tenant preview with nothing deployed.

Proof: Take one page picture with ua-browser of the app preview after adding a pizza, at 1680 wide (within 5 minutes; on failure report it and carry on), and read back the page showing its data source, the cart lines state and the cart count and total.

### t10 · Lay out the Cart page

Body:
Lay out the page zz-pizza-cart inside app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com, in solution e_6b0f280d6169ec11745eb254.
Its contract lines in the spec give its job and its design: a lead cart lines region, a support total panel and a quiet empty note, in that order. A cart line shows its name, size, unit price, a quantity stepper and a remove control; the total panel shows the order total and a Checkout button.
Build those regions with the app look from t7: warm palette, Nunito, the look's sizes, radii and gaps, one lead region.
Pick no colours of your own and do not bind data in this task; the page-bind task after it binds the cart state and the total.
Do not publish the app. The page must work on the tenant preview with nothing deployed.

Proof: Take one page picture with ua-browser of the app preview on the Cart page, at 1680 wide (within 5 minutes; on failure report it and carry on), and read the page back with its three regions in order.

### t11 · Bind the Cart page to the cart state

Body:
Bind the data of page zz-pizza-cart in app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com.
It reads the same cart lines state (local storage) the menu page writes and shows each line with its name, size, unit price and quantity, with a working quantity stepper and a remove control.
The total panel shows the order total in AED, recomputed from the line totals, and a Checkout button that opens the checkout page.
An empty cart shows the empty note and no total.
Keep the state names the spec's state line gives.
Do not publish the app. The page must work on the tenant preview with nothing deployed.

Proof: Take one page picture with ua-browser of the app preview on the Cart page after changing a quantity, at 1680 wide (within 5 minutes; on failure report it and carry on), and read back the page with how the total is computed.

### t12 · Lay out the Checkout page

Body:
Lay out the page zz-pizza-checkout inside app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com, in solution e_6b0f280d6169ec11745eb254.
Its contract lines in the spec give its job and its design: a lead order form (name, address and phone), a support payment note, a support submit bar and a later placed order region, in that order.
Build those regions with the app look from t7: warm palette, Nunito, the look's sizes, radii and gaps, one lead region.
Pick no colours of your own and do not bind data in this task; the page-bind task after it wires the form, the mocked payment note and the submit.
Do not publish the app. The page must work on the tenant preview with nothing deployed.

Proof: Take one page picture with ua-browser of the app preview on Checkout, at 1680 wide (within 5 minutes; on failure report it and carry on), and read the page back with its regions in order, including the payment note.

### t13 · Bind the Checkout page, order writing and mocked payment

Body:
Bind the data of page zz-pizza-checkout in app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com.
The form takes name, address and phone, all required, and validates them before submitting.
Payment is mocked: the payment note says clearly that payment is mocked and no real payment is taken, and the page calls no payment provider and no external host. Totals are in AED.
On submit it writes one row to zz-pizza-orders (id from t2) with status placed, paymentStatus mocked_paid, the three fields and the cart total, then writes the cart lines to zz-pizza-order-items (id from t3) with the order lookup, the pizza lookup, quantity, unitPrice and lineTotal.
All writes are the page's own record writes, so the checkout works on the preview with nothing deployed. Say in the report that the page writes the records itself.
After a successful submit it shows the new order with a link to the tracking page, stores its id in the placed order id state (local storage) and clears the cart lines state.
Do not publish the app.

Proof: Take two page pictures with ua-browser of the app preview on Checkout, at 1680 wide, one of the form and one after a submit with the created order shown, both at 1680 wide and each within 5 minutes; on failure report it and carry on, and read back the order and its item records created.

### t14 · Lay out the Order tracking page

Body:
Lay out the page zz-pizza-tracking inside app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com, in solution e_6b0f280d6169ec11745eb254.
Its contract lines in the spec give its job and its design: a lead status tracker with the four steps placed, preparing, out for delivery and delivered, a support order summary, a support advance button and a quiet empty note, in that order.
Build those regions with the app look from t7: warm palette, Nunito, the look's sizes, radii and gaps, one lead region.
Pick no colours of your own and do not bind data in this task; the page-bind task after it binds the order, the items and the advance button.
Do not publish the app. The page must work on the tenant preview with nothing deployed.

Proof: Take one page picture with ua-browser of the app preview on Tracking, at 1680 wide (within 5 minutes; on failure report it and carry on), and read the page back with its four regions in order and the four tracker steps.

### t15 · Bind the Tracking page to the order and the status change

Body:
Bind the data of page zz-pizza-tracking in app zz-pizza-app (id from t7) on host ai-factory.engineering.unifyapps.com.
It reads the placed order id state (local storage) and falls back to the sample order from t5 (id given by the router), then shows that order from zz-pizza-orders (id from t2) with its items and quantities from zz-pizza-order-items (id from t3) in the order summary.
The status tracker marks the steps reached and names the current one out of placed, preparing, out_for_delivery, delivered.
The Advance status button must work on the preview with nothing deployed. Try the automation zz-pizza-order-status (id from t6) first; if it is not callable undeployed, the page writes the order's status record itself instead, and the report says plainly that the automation was not callable and the page wrote the record. After either path, refresh the tracker. The button is disabled on delivered.
Do not publish the app and do not deploy the automation.

Proof: Take one page picture with ua-browser of the app preview on Tracking after the status moved, at 1680 wide (within 5 minutes; on failure report it and carry on), read back the order's status, and say in the report which path moved it (the automation or the page's own record write).

### t16 · Review the Menu page

Body:
Read back the page zz-pizza-menu in app zz-pizza-app on ai-factory.engineering.unifyapps.com with the page pictures your own instructions ask for, every one at 1680 wide.
Check the pizza list shows name, size and price in AED, that only available pizzas show, that Add to cart raises the cart count and total, and that the cart bar links to the cart.
Check the page applies the app look: warm palette, Nunito, the look's sizes and gaps, one lead region.
Read only: change nothing, publish nothing and deploy nothing.
Report the page as ok, or with finding lines and the one change wanted for each. Take the picture within 5 minutes; if it fails, report the failure and carry on.

Proof: The page status line with the picture taken, or the finding lines with the one change wanted each.

### t17 · Review the Cart page

Body:
Read back the page zz-pizza-cart in app zz-pizza-app on ai-factory.engineering.unifyapps.com with the page pictures your own instructions ask for, every one at 1680 wide.
Check each cart line shows name, size, unit price and quantity, that the quantity stepper changes the quantity and the total recomputes, that remove takes a line out, and that the empty cart shows the empty note and no total.
Check the page applies the app look: warm palette, Nunito, the look's sizes and gaps, one lead region.
Read only: change nothing, publish nothing and deploy nothing.
Report the page as ok, or with finding lines and the one change wanted for each. Take the picture within 5 minutes; if it fails, report the failure and carry on.

Proof: The page status line with the picture taken, or the finding lines with the one change wanted each.

### t18 · Review the Checkout page

Body:
Read back the page zz-pizza-checkout in app zz-pizza-app on ai-factory.engineering.unifyapps.com with the page pictures your own instructions ask for, every one at 1680 wide.
Check name, address and phone are required and validated, that the payment note says payment is mocked and no real payment is taken, and that no payment provider or external host is called.
Check a submit writes the order and its items and shows the placed order with a link to tracking, and that the cart is cleared.
Check the page applies the app look: warm palette, Nunito, the look's sizes and gaps, one lead region.
Read only: change nothing, publish nothing and deploy nothing.
Report the page as ok, or with finding lines and the one change wanted for each. Take the picture within 5 minutes; if it fails, report the failure and carry on.

Proof: The page status line with the picture taken, or the finding lines with the one change wanted each.

### t19 · Review the Tracking page

Body:
Read back the page zz-pizza-tracking in app zz-pizza-app on ai-factory.engineering.unifyapps.com with the page pictures your own instructions ask for, every one at 1680 wide.
Check the tracker shows the four steps placed, preparing, out for delivery, delivered, marks the reached ones and names the current one, and that the order summary shows the order and its items with quantities.
Check the Advance status button moves the order one step on the preview with nothing deployed and the tracker refreshes, and that it is disabled on delivered.
Check the page applies the app look: warm palette, Nunito, the look's sizes and gaps, one lead region.
Read only: change nothing, publish nothing and deploy nothing.
Report the page as ok, or with finding lines and the one change wanted for each. Take the picture within 5 minutes; if it fails, report the failure and carry on.

Proof: The page status line with the picture taken, or the finding lines with the one change wanted each.

