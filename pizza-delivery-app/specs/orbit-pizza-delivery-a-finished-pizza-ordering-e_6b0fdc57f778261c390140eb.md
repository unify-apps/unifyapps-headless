---
nebula: 3
mode: "sonic"
format: "spec"
title: "Orbit Pizza Delivery — a finished pizza ordering app"
touches: [{"kind":"object","name":"Pizza Menu Item"},{"kind":"object","name":"Pizza Order"},{"kind":"object","name":"Pizza Order Item"},{"kind":"automation","name":"Place Pizza Order"},{"kind":"app","name":"Orbit Pizza Delivery","id":"orbit-pizza-delivery"},{"kind":"page","name":"Menu","id":"e_6b0fdb04dfeb7c2b38ec3af1"},{"kind":"page","name":"Order","id":"e_6b0fdb04f778261c3901377d"},{"kind":"page","name":"My Orders","id":"e_6b0fdb04dfeb7c2b38ec3af8"}]
askBeforeDeploy: true
releaseYes: [{"action":"deploy","kind":"automation","name":"Place Pizza Order"},{"action":"publish","kind":"app","name":"Orbit Pizza Delivery","id":"orbit-pizza-delivery"}]
acceptedAt: "2026-12-02T08:52:39.167Z"
acceptedBy: {"clientId":"0925fa7d-0407-401f-8952-b8029bfddd3d"}
planIds: ["e_6b0fdc57466277122d96ce21"]
latestPlanId: "e_6b0fdc57466277122d96ce21"
planId: "e_6b0fdc57466277122d96ce21"
---
# Orbit Pizza Delivery — a finished pizza ordering app

## Requested outcome
A hungry customer opens the Orbit Pizza Delivery app, reads tonight's pizzas with their prices, builds a cart, gives a delivery name, phone and address and places the order. The order lands in storage with its lines and its total, and the shop sees every order and its status on My Orders. Today the app holds three empty pages, no data and no way to order, so nothing can be bought.

## Scope
The existing no-code app Orbit Pizza Delivery (orbit-pizza-delivery) and its three existing empty pages Menu (/menu), Order (/order) and My Orders (/orders). Three new objects hold the menu and the orders, one new callable automation places an order, and the app is published so the customer can reach it.

## Touches
- object · Pizza Menu Item · new
- object · Pizza Order · new
- object · Pizza Order Item · new
- automation · Place Pizza Order · new
- app · Orbit Pizza Delivery · orbit-pizza-delivery
- page · Menu · e_6b0fdb04dfeb7c2b38ec3af1
- page · Order · e_6b0fdb04f778261c3901377d
- page · My Orders · e_6b0fdb04dfeb7c2b38ec3af8

## Current state (READ)
| entity | id | read | fact the plan depends on | READ / INFERRED |
|---|---|---|---|---|
| app | orbit-pizza-delivery | get_app_overview | exists, WEB, config mode, PUBLIC, version 6, pages Menu, Order, My Orders each with an empty body and no data sources | READ |
| page Menu | e_6b0fdb04dfeb7c2b38ec3af1 | get_page_paths | address /menu | READ |
| page Order | e_6b0fdb04f778261c3901377d | get_page_paths | address /order | READ |
| page My Orders | e_6b0fdb04dfeb7c2b38ec3af8 | get_page_paths | address /orders | READ |
| object Pizza Menu Item | OBJ_pizza_menu_item | get_objects | missing | READ |
| object Pizza Order | OBJ_pizza_order | get_objects | missing | READ |
| object Pizza Order Item | OBJ_pizza_order_item | get_objects | missing | READ |
| automation Place Pizza Order | planned | search_workflows nameContains Pizza | no automation of that name | READ |

## Contract
- app look · Orbit Pizza Delivery: San Marzano tomato crates, mozzarella, basil and a wood-fired oven · light because hungry customers browse it in daylight and staff read it in a lit shop · use daily because the shop and its customers open it every day · primary #B3371F / #8F2B17 / #6E2111 · page #FBF7F2 · surface #FFFFFF / #F3ECE3 · text #241C16 / #6B5D52 · borders #E3D8CB / #EFE7DC · status #2F6B3A / #9A6A00 / #A32B22 · font Figtree (warm, plain, exact) · type 12 / 14 / 18 / 24 / 36 · weights 400 / 600 · radius 4px / 8px / 16px · comfortable · gaps 12 inside / 32 between · groups cards around each pizza, the cart and each order, open sections on the page colour for headings · depth shadows, three steps falling the same way · icons one line set, 1.5px stroke, 16 and 20px · bold the menu grid with each pizza's price and its Add button, leading the menu · motion the cart bar total and count ticking up as a pizza is added · brand none named · not white cards with an orange button on each because that fits any food-delivery clone · leads the menu with its prices, and each order's status; steps back delivery areas and settings
- state · Orbit Pizza Delivery: cart in local storage · written by Menu, Order · read by Menu, Order; last order code in local storage · written by Order · read by My Orders

### Objects
- object · create · Pizza Menu Item (OBJ_pizza_menu_item): name string, required, nameField, searchable, sortable; description string format textarea; price number, required, sortable; category string format single-select with codes classic "Classic", veggie "Veggie", meat "Meat", specialty "Specialty"; imageUrl string; available boolean default true; prepMinutes integer.
- object · create · Pizza Order (OBJ_pizza_order): orderCode string format auto-generate, prefix ORD, startFrom 1001, primaryKey true, required, searchable, sortable; customerName string required; phone string required; address string format textarea required; status string format single-select default placed with codes placed "Placed", preparing "Preparing", out_for_delivery "Out for delivery", delivered "Delivered", cancelled "Cancelled"; total number; itemCount integer; placedAt integer format date-time dateFormat epoch; notes string format textarea.
- object · create · Pizza Order Item (OBJ_pizza_order_item): orderId string format single-select foreignKey reference ENTITY_ID:OBJ_pizza_order; itemId string format single-select foreignKey reference ENTITY_ID:OBJ_pizza_menu_item; itemName string; quantity integer; unitPrice number; lineTotal number.
- record · seed · Pizza Menu Item: Margherita 32 veggie "San Marzano tomato, fior di latte mozzarella and basil." 12; Diavola 42 meat "Tomato, mozzarella and spicy Calabrian salami." 14; Quattro Formaggi 46 veggie "Mozzarella, gorgonzola, taleggio and parmesan." 14; Prosciutto e Funghi 44 meat "Tomato, mozzarella, cooked ham and chestnut mushrooms." 15; Ortolana 38 veggie "Tomato, mozzarella, grilled courgette, aubergine and peppers." 14; Tonno e Cipolla 43 meat "Tomato, mozzarella, tuna and red onion." 14; Calzone Ripieno 45 specialty "Folded pizza with ricotta, mozzarella and salami." 18; Nutella Dolce 30 specialty "Sweet pizza with hazelnut spread and icing sugar." 10. Every row available true, imageUrl empty, price as the amount in the tenant's default currency.

### Automation
- automation · create · Place Pizza Order: a callable automation. Inputs: customerName string, phone string, address string, notes string, items as a JSON array of objects each holding itemId string and quantity integer. Results: orderCode string, status string, total number, itemCount integer. It prices each line from the menu row the itemId names, writes one order row with status placed and placedAt as the current epoch milliseconds, writes one order item row per cart line, and returns the order code, the status, the total and the item count. An empty items array returns status empty_cart and writes nothing; an itemId that is not on the menu returns status unknown_item and writes nothing.

### Pages
- job · Menu: for hungry customers on a phone or a laptop, several times a week · answers what pizzas does Orbit have tonight?; what is in each one and what does it cost? · main action add a pizza to the cart · states loading, nothing on the menu tonight, could not load the menu · signals available: a pizza the shop has turned off is not shown at all
- design · Menu:
  - lead · Menu grid: one card per pizza with its name, its description, its price and an Add button · serves answers 1 and 2, main action
  - support · Cart bar: how many pizzas are in the cart and what the cart costs, with a button to the Order page · serves main action
  - quiet · Nothing on tonight: a plain message when no pizza is available · serves states (nothing on the menu tonight)
  - quiet · Loading and failure: a skeleton grid while the menu loads, and a message with Retry when the read fails · serves states (loading, could not load the menu)
- job · Order: for a customer who has finished picking pizzas, once per order · answers what is in my cart and what does it cost?; where should it be delivered and how do I place it? · main action place the order · states empty cart, loading, order placed, could not place the order · signals total: the cart total falls when a line is removed; status: placed once the order is accepted
- design · Order:
  - lead · Cart lines: one row per pizza in the cart with its quantity, its line total, and a stepper or a remove control on the row · serves answers 1, main action
  - support · Delivery details: name, phone, address and a note, each with its inline error, and the order total above the Place order button · serves answers 2, main action
  - quiet · Empty cart: what shows when no pizza is in the cart, with a link back to the Menu · serves states (empty cart)
  - quiet · Placed: the order code and its status after the order is accepted, with a link to My Orders · serves states (order placed), signals status
  - later · Order failure: the reason the order could not be placed, with Retry, waiting beside the Place order button · serves states (could not place the order)
- job · My Orders: for customers and shop staff, every few minutes during service · answers which orders are in and what state is each in?; is my order there and how far along is it? · main action none · states loading, no orders yet, could not load the orders · signals status: placed, preparing, out for delivery and delivered each read differently, and a cancelled order reads as cancelled
- design · My Orders:
  - lead · Order list: one row per order, newest first, with its code, the customer name, the total, when it was placed and its status · serves answers 1 and 2
  - support · My order: the row whose code matches the code this browser placed, marked as yours · serves answers 2
  - quiet · Nothing yet: what shows when no order has been placed · serves states (no orders yet)
  - quiet · Loading and failure: a skeleton list while the orders load, and a message with Retry when the read fails · serves states (loading, could not load the orders)

### Page data
- Menu reads OBJ_pizza_menu_item for the rows whose available is true, one card per row, and Add writes the cart in local storage.
- Order reads the cart from local storage, writes last order code in local storage when the order is accepted, and calls Place Pizza Order.
- My Orders reads OBJ_pizza_order newest first, with the status of each order.

## Business rules
- The app stays PUBLIC: a customer orders without signing in. Nothing on the pages is limited to a group.
- A price is shown as an amount in the tenant's default currency; no currency symbol is stored in a row.
- A pizza the shop has turned off is not shown to a customer at all.
- The cart lives in the browser, so a page reload keeps it; it is cleared once an order is accepted.
- An order is never edited or removed from a page. The status of an order is changed by the shop on the tenant, not by a customer.
- A failed read shows a plain message with Retry; it never leaves a blank page.
- Every form field shows its own error, and the Place order button is disabled while the order is being placed.

## Proof
| entity | read-back | expected line |
|---|---|---|
| Pizza Menu Item | get_objects | the object with every field the body lists, each with its JSON Schema type |
| Pizza Order | get_objects | the object with every field the body lists, each with its JSON Schema type |
| Pizza Order Item | get_objects | both foreign keys reference their object id |
| Pizza Menu Item rows | get_records | each seeded pizza with its price and its category code |
| Place Pizza Order | search_workflows | DEPLOYED, with the saved version the logic task reported |
| Menu | get_page_outlines and the two shots | every planned region, and the grid leading the page |
| Order | get_page_outlines and the two shots | every planned region, and the cart lines leading the page |
| My Orders | get_page_outlines and the two shots | every planned region, and the order list leading the page |
| Orbit Pizza Delivery | the publish reply | the live address and the page addresses |

## Ready when
- A customer can open the app, read the menu with prices, add pizzas, place an order and see that order on My Orders.
- deploy Place Pizza Order
- publish Orbit Pizza Delivery

## Assumptions
- Check this: the app is PUBLIC, so every customer sees every order on My Orders; My Orders marks the order this browser placed.
- Check this: the pizza prices and the menu rows are the ones written above, in the tenant's default currency.
- The app keeps its id orbit-pizza-delivery and its page addresses /menu, /order and /orders; Menu becomes the default page.
- The existing automation "Add pizza to cart" on this tenant is not touched.
