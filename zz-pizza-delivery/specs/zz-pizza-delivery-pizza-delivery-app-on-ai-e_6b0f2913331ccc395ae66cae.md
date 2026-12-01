---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-pizza-delivery — pizza delivery app on ai-factory.engineering.unifyapps.com"
touches: [{"kind":"object","name":"zz-pizza-pizzas"},{"kind":"object","name":"zz-pizza-orders"},{"kind":"object","name":"zz-pizza-order-items"},{"kind":"automation","name":"zz-pizza-order-status"},{"kind":"app","name":"zz-pizza-app"},{"kind":"page","name":"zz-pizza-menu"},{"kind":"page","name":"zz-pizza-cart"},{"kind":"page","name":"zz-pizza-checkout"},{"kind":"page","name":"zz-pizza-tracking"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-01T20:07:47.396Z"
acceptedBy: {"clientId":"affdf170-2c71-4a65-a2a6-e73f6831c75b"}
planIds: ["e_6b0f2913896707208110be07"]
latestPlanId: "e_6b0f2913896707208110be07"
planId: "e_6b0f2913896707208110be07"
---
# zz-pizza-delivery — pizza delivery app on ai-factory.engineering.unifyapps.com

## Requested outcome
A pizza delivery app for the tenant: a Menu of pizzas with name, size and price; a Cart that adds
pizzas, changes quantity and shows the total; a Checkout that takes name, address and phone with
payment mocked (no real payment); and Order tracking where an order moves through the statuses
placed, preparing, out for delivery and delivered. A few sample pizzas and one sample order are
created as test data. Prices are in AED. Nothing is published and nothing is deployed.

## Contract
- app look · zz-pizza-app: warm and appetite-led · light because a hungry person orders on a phone in a bright room · use daily because a customer opens it for one quick order at a time · primary #C2410C / #9A3412 / #7C2D12 · page #FFFBF5 · surface #FFFFFF / #FFF4E6 · text #1C1917 / #57534E · borders #E7E5E4 / #F5F5F4 · status #15803D / #B45309 / #B91C1C · font Nunito (round and friendly) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 6px / 10px / 16px · compact · gaps 8 inside / 24 between · groups each pizza is one card, the cart a bordered panel, the tracker one rail of four steps · depth flat with a soft shadow on cards · icons Lucide outline · bold the four-step order tracker · motion none because a delivery tracker reads better when the step happens at once · brand none named · not red-and-yellow fast-food because that is the default every pizza app reaches for · leads the pizza price and the Add to cart button
- job · zz-pizza-menu: for a hungry customer on a phone, once per order · answers which pizzas are on the menu and what each costs · main action add a pizza to the cart · states loaded, empty, item added · signals cart count and cart total, changed by Add to cart on this page
- job · zz-pizza-cart: for the same customer a moment later, once per order · answers what is in the cart and what the total is · main action go to checkout · states items in cart, empty cart · signals quantity and total, changed by the quantity stepper on this page
- job · zz-pizza-checkout: for the same customer at the end of the order · answers what name, address and phone the order needs and whether payment is real · main action place the order · states empty, invalid, placed · signals the placed order, changed by the Place order button on this page
- job · zz-pizza-tracking: for the same customer after ordering, every few minutes until it arrives · answers where the order is now and whether it is nearly here · main action advance the order for the demo · states placed, preparing, out for delivery, delivered · signals the order status, changed by the Advance status button on this page
- state · zz-pizza-app: cart lines in local storage · written by zz-pizza-menu, zz-pizza-cart · read by zz-pizza-cart, zz-pizza-checkout; placed order id in local storage · written by zz-pizza-checkout · read by zz-pizza-tracking
- design · zz-pizza-menu:
  - lead · pizza list: one card per pizza with its name, size and price, and an Add to cart button · serves what is on the menu and what it costs
  - support · cart bar: the number of items and the running total, with a button to the cart · serves adding a pizza to the cart
  - quiet · empty note: a line that says no pizzas are on the menu when the list is empty · serves the empty state
- design · zz-pizza-cart:
  - lead · cart lines: each pizza with name, size, unit price, a quantity stepper and a remove control · serves what is in the cart
  - support · total panel: the order total and a Checkout button · serves the total and going to checkout
  - quiet · empty note: a line that says the cart is empty, with no total · serves the empty cart state
- design · zz-pizza-checkout:
  - lead · order form: name, address and phone, all required, with their validation · serves what the order needs
  - support · payment note: a clear line that payment is mocked and no real payment is taken · serves whether payment is real
  - support · submit bar: the total and the Place order button · serves placing the order
  - later · placed order: the new order and a link to tracking, shown after the order is placed · serves the placed state
- design · zz-pizza-tracking:
  - lead · status tracker: four steps placed, preparing, out for delivery, delivered, with the current one named · serves where the order is now
  - support · order summary: the order and its items with quantities · serves what was ordered
  - support · advance button: moves the order to the next status, disabled on delivered · serves advancing the order
  - quiet · empty note: a line that asks for an order when none is chosen · serves the no order state

## Touches
- object · zz-pizza-pizzas · new
- object · zz-pizza-orders · new
- object · zz-pizza-order-items · new
- automation · zz-pizza-order-status · new
- app · zz-pizza-app · new
- page · zz-pizza-menu · new
- page · zz-pizza-cart · new
- page · zz-pizza-checkout · new
- page · zz-pizza-tracking · new

## Ready when
- The three objects exist with the fields the pages read, and the sample rows are readable back by id.
- The app zz-pizza-app opens with the four pages, and Menu, Cart, Checkout and Tracking all work on the
  tenant preview with nothing deployed. Where a page would need the automation and it cannot run
  undeployed, the page writes the record itself and the report says so.
- Payment on Checkout is mocked, says so on the page, and prices are in AED.
- One sample order can be moved through all four statuses and shows its current status on Tracking.
- Each page has one picture at 1680 wide, taken in at most 5 minutes; a picture that fails is reported
  and the work carries on.
- No publish, no deploy and no delete is run by any member.
