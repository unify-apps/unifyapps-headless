---
nebula: 3
mode: "sonic"
format: "spec"
title: "Coffee Delivery App"
touches: [{"kind":"app","name":"Coffee Delivery"},{"kind":"page","name":"Menu"},{"kind":"page","name":"Cart"},{"kind":"page","name":"Checkout"},{"kind":"page","name":"Order placed"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-02T10:05:17.920Z"
acceptedBy: {"clientId":"75e38f4b-d6b5-4146-ab3e-92fe1fad74d9"}
planIds: ["e_6b0fed5e466277122d9b59a0"]
latestPlanId: "e_6b0fed5e466277122d9b59a0"
planId: "e_6b0fed5e466277122d9b59a0"
---
# Coffee Delivery App

## Requested outcome
A coffee shop can take orders online instead of only over the counter: a customer browses the coffee menu, adds drinks to a cart, checks out with a delivery address and sees the order confirmed. A staff member gets the same app on the tenant under the Coffee Delivery solution. Today there is no menu and no way to place an order on this tenant.

## Scope
One new no-code app, Coffee Delivery, on orbit.uat.unifyapps.com, with four pages that hold the menu, the cart, the delivery form and the confirmation. No tenant object, connection or automation is created, and no back end is wired beyond what the platform gives a new app. The platform's own sign-in page is used as it is. Excluded: payment, order history, delivery tracking and a staff console.

## Touches
- app · Coffee Delivery · new
- page · Menu · new
- page · Cart · new
- page · Checkout · new
- page · Order placed · new

## Current state (READ)
| entity | id | read | fact the plan depends on | READ / INFERRED |
|---|---|---|---|---|
| Coffee Delivery (app) | coffee-delivery | get_app_overview on the planned id, and a search with the exact name | not found; no app of that name | READ |
| Menu (page) | new | page list of the new app | the new app is empty | READ |
| Cart (page) | new | page list of the new app | the new app is empty | READ |
| Checkout (page) | new | page list of the new app | the new app is empty | READ |
| Order placed (page) | new | page list of the new app | the new app is empty | READ |

## Contract

### app · Coffee Delivery
The one new app every page below lives in. It holds the look, the menu, the cart and the order for as long as the customer's tab is open, with no tenant object behind it.
- Address: the app's own home is the Menu page.
- Menu today: no app of this name on the tenant.
- Menu after: Coffee Delivery with the four pages below, in the app's own navigation.
- Stays the same: every other app on the tenant.

- app look · Coffee Delivery: warm roast-house, kraft paper and espresso · light because customers order in daylight at a bright counter · use demo because it is a customer-facing ordering app a person meets a few times · primary #6F4E37 / #5A3E2B / #3E2A1D · page #FBF7F2 · surface #FFFFFF / #F4EDE5 · text #221A14 / #6B5B4E · borders #E3D8CC / #EFE7DE · status #2F6B4F / #9A6A1F / #9E2B2B · font Manrope (calm, warm, clear) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 6px / 10px / 16px · comfortable · gaps 8 inside / 24 between · groups cards around each drink and each order line, sections open on the page colour · depth flat, borders only · icons one line set, 1.5px stroke, 16 and 20px · bold the drink card with its price and quantity stepper, laid across the top of the menu · motion the cart count ticking up when a drink is added · brand none named · not white cards with a blue button on each because that fits any ordering app · leads the drinks and their prices; steps back the delivery form and the sign-in
- state · Coffee Delivery: cart in session storage · written by Menu, Cart · read by Cart, Checkout; order in session storage · written by Checkout · read by Order placed

### page · Menu
The drinks the shop sells, and the one place a customer starts an order.

- job · Menu: for a customer deciding what to drink, on a phone at home, a few times · answers what coffee can I order?; what does it cost? · main action add a drink to the cart · states loading, nothing in this category, could not load · signals the cart count: over zero when the cart holds something
- design · Menu:
  - lead · Drinks for the chosen category: one card per drink with its name, its short description, its price and its quantity stepper, and an Add button on each card · serves answers 1, main action
  - support · Category strip: Hot coffee, Cold coffee, Tea and Bakery as a row of chips, the chosen one filled with the accent · serves answers 1
  - support · Cart bar: the number of drinks in the cart and the running total, with a button through to the Cart · serves main action, states
  - quiet · Nothing in this category: a short line with a button back to Hot coffee · serves states (nothing in this category)
- Reads: the menu held in the app, no object.

### page · Cart
Everything the customer has chosen so far, and the way on to checkout.

- job · Cart: for a customer who has added drinks, on a phone, once per order · answers did I get everything?; what will it cost? · main action go to checkout · states loading, cart empty · signals the order total: it re-adds the moment a quantity changes
- design · Cart:
  - lead · Cart lines: one row per drink with its name, unit price, quantity stepper and line total, and a Remove on the row · serves answers 1, main action
  - support · Order summary: the subtotal, the flat delivery fee of 2.00, the tip and the grand total as labelled rows · serves answers 2
  - support · Checkout action: the primary button through to Checkout, disabled while the cart is empty · serves main action
  - quiet · Cart is empty: a short line and a button back to the Menu · serves states (cart empty)
- Reads: the app's cart.
- Opens: Cart (the checkout button).

### page · Checkout
The delivery details and the last confirmation before the order is placed.

- job · Checkout: for a customer ready to order, on a phone, once per order · answers where is it going?; is this right? · main action place the order · states placing, missing a required detail, could not place · signals the place-order button: disabled while the order is being sent
- design · Checkout:
  - lead · Delivery details: full name, phone, street address, city and a delivery note, each with its label and its message under the field when it is missing · serves answers 1
  - support · Order summary: the drinks, the subtotal, the delivery fee, the tip and the total, read back from the cart · serves answers 2
  - support · Tip: None, 10% and 15% as a row of chips, the chosen one filled with the accent · serves answers 2
  - support · Place order: the primary button that sends the order and opens Order placed · serves main action, states
- Writes: the app's order.

### page · Order placed
The receipt: the order number, when it arrives and where it is going.

- job · Order placed: for a customer who has just ordered, on a phone, once per order · answers did my order go through?; when does it arrive? · main action go back to the menu · states no order in this tab · signals order present or absent in this tab: present once the order is placed
- design · Order placed:
  - lead · Order confirmed: the order number set large, with the estimated delivery time under it · serves answers 1, 2
  - support · Delivering to: the name, the street and the city the order was placed with · serves answers 2
  - support · Order again: the primary button back to the Menu · serves main action
  - quiet · No order in this tab: a short line and a button back to the Menu · serves states (no order in this tab)
- Reads: the app's order.

## Business rules
Sign-in is the platform's own page; the app never draws one. A drink can be ordered in a whole quantity of one or more, and quantity zero takes the row out of the cart. The delivery fee is a flat 2.00 and is shown on the Cart and the Checkout. The order total is the summed line totals plus the delivery fee plus the chosen tip. The menu is the same for every signed-in customer and is held in the app, not read from an object. The cart and the order live in session storage, so a closed tab starts an empty cart.

## Proof
| entity | read-back | expected line |
|---|---|---|
| app · Coffee Delivery | get_app_overview and the page list of the app | the app exists with its pages Menu, Cart, Checkout and Order placed [visual] |
| page · Menu | get_page_outlines · get_blocks | the category strip, the drink cards with their steppers and the cart bar [visual] |
| page · Cart | get_page_outlines · get_blocks | the cart lines, the order summary and the checkout button [visual] |
| page · Checkout | get_page_outlines · get_blocks | the delivery fields, the tip chips and the place-order button [visual] |
| page · Order placed | get_page_outlines · get_blocks | the order number, the delivery time and the address [visual] |

## Ready when
- The app Coffee Delivery exists with its own look and its pages Menu, Cart, Checkout and Order placed.
- Each of the four pages opens in the app with the regions the Contract names, at its address.
- Nothing is published and nothing is deployed.

## Not proven when done
No read-back can prove that a real customer completes a payment, so payment is out of scope. Whether the browser keeps an order number a customer saw is only settled by opening the app in a browser and placing an order.
