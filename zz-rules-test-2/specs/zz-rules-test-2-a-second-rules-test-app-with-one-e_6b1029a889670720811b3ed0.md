---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-rules-test-2 — a second rules-test app with one Hello page"
touches: [{"kind":"app","name":"zz-rules-test-2"},{"kind":"page","name":"Hello"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-02T14:22:32.625Z"
acceptedBy: {"clientId":"40ec9d9b-1602-4675-9556-55186b0593c0"}
planIds: ["e_6b1029a889670720811b3ed5"]
latestPlanId: "e_6b1029a889670720811b3ed5"
planId: "e_6b1029a889670720811b3ed5"
---
# zz-rules-test-2 — a second rules-test app with one Hello page

## Requested outcome

A new no-code app named "zz-rules-test-2" on the tenant
ai-factory.engineering.unifyapps.com. It holds one page named "Hello" with a
heading that says "Rules test" and one short line of text under it.
No objects, no automations, nothing published, nothing deployed, nothing
deleted. The existing app zz-rules-test and its own session are left untouched.

## Touches

- app · zz-rules-test-2 · new
- page · Hello · new

## Contract

- app look · zz-rules-test-2: none because the person asked only for a plain rules test page with a heading and one short text line, and named no design direction, brand or colours, so the tenant's default app look is kept.
- job · Hello: for anyone checking the rules of this tenant, on this tenant, once · answers does the page show the heading Rules test and one short text line under it? · main action none · states one steady state · signals none
- design · Hello:
  - lead · Heading: the heading "Rules test" at the top of the page · serves answers 1
  - support · Text line: one short line of plain text under the heading · serves answers 1

## Ready when

The app zz-rules-test-2 exists on the tenant with one page Hello that shows the
heading "Rules test" and one short line of text under it; the page is left
unpublished; no objects, automations, deploys or deletes were made and the app
zz-rules-test is unchanged.
