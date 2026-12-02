---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-menu-test — a small coffee-shop ordering app with one Menu page"
touches: [{"kind":"app","name":"zz-menu-test"},{"kind":"page","name":"Menu"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-02T14:53:28.152Z"
acceptedBy: {"clientId":"5af1c441-1ef9-45c3-8cae-18ee4409ce1c"}
planIds: ["e_6b1030e889670720811ba25b"]
latestPlanId: "e_6b1030e889670720811ba25b"
planId: "e_6b1030e889670720811ba25b"
---
# zz-menu-test — a small coffee-shop ordering app with one Menu page

## Requested outcome
Build a small ordering app named zz-menu-test on ai-factory.engineering.unifyapps.com, with one
no-code app and one Menu page for a coffee shop. A customer at the counter sees category tabs, a
list of drinks each with name, price and a short description, a quantity stepper and an Add button
on each drink, and a cart bar at the bottom showing the item count and the total. The drinks are
sample data held inside the page only. Nothing is published, nothing is deleted, and no objects,
automations or other tenant entities are created.

App kind: no-code app, from the request's own words — "one Menu page" and "sample data inside the
page only": a page built in the page builder with the sample drinks held inside that page. The
request names no code, React, git, custom component or SDK, so it is not a code app.

## Touches
- app · zz-menu-test · new
- page · Menu · new

## Contract
- app · create · zz-menu-test: name zz-menu-test, one page Menu, no other page
- page · create · Menu: one page named Menu in app zz-menu-test, sample drink data inside the page only, no data source
- app look · zz-menu-test: warm cafe, calm and quiet · light because a customer reads it standing at a counter in daylight · use demo because the sample drinks are only for a quick look · primary #6F4E37 / #8A6A50 / #46301F · page #FAF6F1 · surface #FFFFFF / #F3EDE6 · text #2B211A / #6E5F53 · borders #E3D9CE / #EFE8E0 · status #2E7D4F / #8A5A12 / #C0392B · font Nunito (friendly rounded) · type 12 / 14 / 18 / 30 / 48 · weights 400 / 600 · radius 4px / 8px / 12px · compact · gaps 8 inside / 24 between · groups each drink on one bordered row, tabs in one row · depth borders · icons Lucide outline · bold the cart bar total · motion none because a menu should not move while ordering · brand none named · not a dark nightclub menu because dark is the default for coffee apps and hides the prices · leads the drink names, then the cart bar
- job · Menu: for a coffee-shop customer at the counter, on a phone, once per order · answers what drinks are there and what does each cost?; what is in my cart and what do I owe? · main action Add a drink to the cart · states cart empty, items in cart, a category with no drinks · signals cart item count and total: change on every Add and on every quantity change
- design · Menu:
  - lead · Drinks: the selected category's drinks, one row each with the drink name, its price and a short description, a quantity stepper and an Add button · serves answers 1, main action
  - support · Categories: one tab per category, the selected tab showing that category's drinks · serves answers 1
  - quiet · Cart bar: fixed at the bottom, the item count and the total, and the empty-cart state · serves answers 2, states

## Business rules
- The drinks are sample data held inside the Menu page only. No object, record, data source, connector or automation is created.
- Every drink row has a quantity stepper and an Add button; Add puts that many of that drink in the cart.
- The cart bar shows the number of items in the cart and the total price, and updates as items are added.
- Nothing is published and nothing is deployed. No app publish, no page publish, no deploy.

## Ready when
- The Menu page exists inside app zz-menu-test and, in its page pictures, shows the category tabs, the drink rows each with name, price, short description, a quantity stepper and an Add button, and a cart bar at the bottom showing item count and total.
- The cart bar count and total change after Add.
- No object, automation or other tenant entity was created.
- The app and the page are not published.

## Assumptions
- Check this: app name zz-menu-test and page name Menu are taken from the request.
- Check this: the drink list, categories and prices are sample values chosen inside the page, because the request names no menu.
