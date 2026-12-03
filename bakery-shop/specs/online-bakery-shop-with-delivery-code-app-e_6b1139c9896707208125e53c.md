---
nebula: 3
mode: "sonic"
format: "spec"
title: "Online bakery shop with delivery (code app)"
touches: [{"kind":"object","name":"Product"},{"kind":"object","name":"Order"},{"kind":"code-app","name":"BakeryShop"}]
askBeforeDeploy: true
releaseYes: [{"action":"publish","kind":"code-app","name":"BakeryShop"}]
acceptedAt: "2026-12-03T09:43:37.728Z"
acceptedBy: {"clientId":"020816a0-2a7c-4c03-bb88-f93b22afe8d4"}
planIds: ["e_6b1139ca331ccc395af96937"]
latestPlanId: "e_6b1139ca331ccc395af96937"
planId: "e_6b1139ca331ccc395af96937"
---
# Online bakery shop with delivery (code app)

## Requested outcome

A Code Builder code app on tenant ai-factory.engineering.unifyapps.com: a React storefront
for an online bakery that sells baked goods and takes delivery orders. The app shows a
product catalog read from a Product object, a cart, and a checkout form that captures the
customer name, phone, delivery address, delivery date and delivery slot, writes an Order
record, and shows an order confirmation with the order id and total. Built with code on the
tenant (Code Builder, manifest.mode code) — not a no-code app and not a repository project.

## Touches

- object · Product · new
- object · Order · new
- code-app · BakeryShop · new

## Ready when

- get_objects shows Product with every field the body lists.
- get_objects shows Order with every field the body lists.
- get_records shows the three starter Product rows.
- get_code_app shows BakeryShop with manifest.mode code and the pushed head.
- publish BakeryShop

## Assumptions

- Check this: the shop is built as one Code Builder code app named BakeryShop on this
  tenant; the Product and Order objects are the tenant objects the app reads and writes.
- Payment is not taken: checkout records the order and its delivery details only.
- Delivery pricing is a flat fee shown in the cart, summed into the order total.
- No sign-in wall in front of the storefront; the app uses Code Builder's template pages.
