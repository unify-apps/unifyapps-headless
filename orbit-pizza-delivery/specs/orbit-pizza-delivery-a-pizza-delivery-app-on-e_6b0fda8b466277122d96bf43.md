---
nebula: 3
mode: "sonic"
format: "spec"
title: "Orbit Pizza Delivery — a pizza delivery app on orbit.uat.unifyapps.com"
touches: [{"kind":"object","name":"Pizza Menu Item"},{"kind":"object","name":"Pizza Customer"},{"kind":"object","name":"Pizza Order"},{"kind":"app","name":"Orbit Pizza Delivery"},{"kind":"page","name":"Menu"},{"kind":"page","name":"Order"},{"kind":"page","name":"My Orders"}]
askBeforeDeploy: true
releaseYes: [{"action":"publish","kind":"app","name":"Orbit Pizza Delivery"}]
acceptedAt: "2026-12-02T08:44:59.387Z"
acceptedBy: {"clientId":"0925fa7d-0407-401f-8952-b8029bfddd3d"}
planIds: ["e_6b0fda8bf778261c390135e7"]
latestPlanId: "e_6b0fda8bf778261c390135e7"
planId: "e_6b0fda8bf778261c390135e7"
---
# Orbit Pizza Delivery — a pizza delivery app on orbit.uat.unifyapps.com

## Requested outcome

The person asked: "create a pizza deliver app on Orbit". They named the tenant
orbit.uat.unifyapps.com, granted full scope authority ("do whatever you want, I
need a finished product"), approved this minimal set and allowed the publish at
the end.

Deliver a working no-code pizza delivery app on the tenant: three storage
objects holding the menu, the customers and the orders; six menu items seeded
so the app has real data; one app whose Menu page lists the available pizzas
with prices, whose Order page lets a person pick a pizza and a quantity and
saves an order, and whose My Orders page lists the orders with their status;
and the app published at the end.

Out of scope: real payments, delivery-partner integration, user sign-in and
roles, and any automation deploy.

## Contract

- app look · Orbit Pizza Delivery: warm pizzeria counter, tomato red on cream, kraft-paper warmth · light because a walk-in orders from a phone in a bright room · use demo because the person shows this finished product once to convince someone · primary #C8321E / #A82715 / #7E1D10 · page #FFF8F2 · surface #FFFFFF / #FDEDE3 · text #2B1A15 / #7A6259 · borders #E8D5C8 / #D8BFAE · status #2E7D32 / #9A6700 / #C0392B · font Figtree (warm, plain, legible) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 4px / 8px / 12px · compact · gaps 8 inside / 24 between · groups one bordered card per pizza and one card around the order form · depth borders with one soft shadow on the order card · icons Lucide outlined, 16 and 20px, 1.5px stroke · bold the price on every menu row, large and heavy at the end of each row · motion one short fade-up of the list after a refresh, none on load · brand none named, the tenant icon registry holds no pizza glyph · not a dark neon delivery look with a green button because it is the default food-app skin and reads as a chain, not a local shop · leads the menu list and its prices, then Add to order; header and footer step back
- job · Menu: for a hungry customer on a phone, once per order · answers what pizzas the shop sells and what each costs; which of them are available now · main action Add to order, carrying the chosen pizza to the Order page · states list loading, list loaded, list empty after a filter, list empty because nothing is available · signals each pizza's availability, changed on the Pizza Menu Item object's available field
- design · Menu:
  - lead · header band: shop name and one warm line of copy · serves what the shop is
  - support · menu list: one bordered card per pizza with name, category, description and the price, with a search box and a category filter above · serves what pizzas and prices
  - support · order buttons: Add to order on each card sets the chosen pizza and moves to the Order page · serves the main action
- job · Order: for the same customer, right after picking a pizza · answers what the order will cost before placing it; did the order go through · main action Place order, which saves the order and shows the confirmation · states nothing chosen yet, ready to place, placing, placed, failed · signals the total price, changed by the pizza choice and the quantity
- design · Order:
  - lead · order form card: customer name, phone, delivery address, pizza picker, quantity stepper, unit price and total · serves what the order will cost
  - support · place button: Place order inside the same card, which saves the order · serves the main action
  - later · confirmation area: under the form it shows the placed line and a link to My Orders, hidden until an order is placed · serves did the order go through
- job · My Orders: for the same customer after ordering · answers which orders were placed and where each one stands · main action refresh the list, none beyond it · states list loading, list with orders, list empty · signals each order's status, changed on the Pizza Order object's status field
- design · My Orders:
  - lead · page header: the title and a refresh button · serves which orders
  - support · order list: one card per order with pizza name, quantity, total, placed time and a status badge · serves where each order stands
  - support · empty state: a line and a link back to the Menu page, hidden while orders exist · serves the empty case
- state · Orbit Pizza Delivery: chosenPizzaName in app variable · written by Menu · read by Order

## Touches

- object · Pizza Menu Item · new
- object · Pizza Customer · new
- object · Pizza Order · new
- app · Orbit Pizza Delivery · new
- page · Menu · new
- page · Order · new
- page · My Orders · new

## Ready when

All fifteen tasks are done: the three objects exist with their fields; six
Pizza Menu Item records are readable; the app Orbit Pizza Delivery exists with
its three pages Menu, Order and My Orders; each page passes its review; and the
app is published and its published URL answers.

- publish Orbit Pizza Delivery
