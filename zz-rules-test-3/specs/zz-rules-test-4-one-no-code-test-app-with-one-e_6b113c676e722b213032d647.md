---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-rules-test-4: one no-code test app with one page"
touches: [{"kind":"app","name":"zz-rules-test-4"},{"kind":"page","name":"Hello"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-03T09:54:47.856Z"
acceptedBy: {"clientId":"1976e91e-4a0c-4d81-894f-04672a7e62ed"}
planIds: ["e_6b113c686e722b213032d64a"]
latestPlanId: "e_6b113c686e722b213032d64a"
planId: "e_6b113c686e722b213032d64a"
---
# zz-rules-test-4: one no-code test app with one page

## Requested outcome

A new no-code app named zz-rules-test-4 holds one page, Hello. Whoever opens it sees a heading that says Rules test, one line of text under it, and a button labelled Say hi under the text. It is a small test app: it holds no object, no automation and nothing published, so it proves the build rules hold on a page with no data behind it. The person asked for this app after the app name zz-rules-test-3 was found already on the tenant and told the team to leave it untouched.

## Touches

- app · zz-rules-test-4 · new
- page · Hello · new

## Contract

- app look · zz-rules-test-4: graph paper and blue-black ink, the faint green rule of a test sheet · light because it is read at a desk in daylight · use demo because it is a small test app looked at once · primary #1F5B4A / #17473A / #0F352B · page #F7F8F5 · surface #FFFFFF / #EFF2EC · text #1B2420 / #5C6A62 · borders #D8DED6 / #E7EBE4 · status #2E6B4F / #8A5A00 / #9A2E2E · font Geist (plain, exact, unfussy) · type 12 / 16 / 24 / 36 / 48 · weights 400 / 600 · radius 4px / 8px / 14px · comfortable · gaps 8 inside / 24 between · groups open sections on the page colour, held by one hairline border · depth flat, borders only · icons one line set, 1.5px stroke, 16 and 20px · bold the Rules test heading, one large line at the top of the page · motion none because nothing on the page changes · brand none named · not white cards with a blue button on each because that fits any admin app · leads the Rules test heading; the Say hi button steps back
- job · Hello: for whoever checks the build, at a desk, once · answers does the test app show its heading, its line and its button? · main action press Say hi · states one static screen, nothing loads · signals none
- design · Hello:
  - lead · Rules test: the page heading, the largest text on the page · serves answers 1
  - support · One line of text: a single sentence under the heading, at body size · serves answers 1
  - quiet · Say hi: one button under the text, the page's only action · serves the main action

## Business rules

- The app is a no-code app: one app task creates it, then one page layout and one page review.
- The app zz-rules-test-3 already on the tenant is not read for content and never written: this plan touches nothing of it.
- No object, no automation, no data source and no page variable is created by this plan.
- Nothing is published and nothing is deployed: `## Ready when` names no release.
- The page holds exactly three things: the heading, the one line of text and the button. No list, no card and no menu entry is added.
- The button is a plain labelled button with no action bound to it, because an action would need an automation, which this request forbids.

## Proof

| entity | read-back | expected line |
|---|---|---|
| app | get_app_overview | the app zz-rules-test-4 with its id, and the stored app look reading back |
| page | get_page_outlines · get_blocks | the heading Rules test, the line of text and the button Say hi in that page order on Hello at /hello [visual] |
| page | reviewer's two shots | the three things show in order and the page matches its job |

## Ready when

- The app zz-rules-test-4 opens in the tenant's preview at /hello with one page named Hello.
- On Hello the heading reads Rules test, one line of text sits under it, and a button labelled Say hi sits under the text, in that order.
- The app holds no object and no automation, and no version of it is published.
- The app zz-rules-test-3 on the tenant is left exactly as it was found.

## Not proven when done

A browser click on Say hi is not proved by a read-back, because the button is asked for with no action behind it; the page review's shots are what show the button is there.

## Assumptions

- Check this: the app id is zz-rules-test-4, the same as the app name, and it becomes the app's sub-domain.
- Check this: Hello is the app's only page and its default page, at /hello. No separate /home page is built, because the request names one page.
- Check this: the app is PRIVATE, the default for a new app, since the request does not say anyone may open it without signing in.
- Check this: the one line of text under the heading is the sentence "This page is a static test of the build rules."
- Check this: the button is labelled Say hi and carries no action, because the request forbids automations.
- Check this: the app look line is written by the app-page-planner defaults, because the request names no colours, font or sizes.
- Check this: this build runs on the existing solution zz-rules-test-3, which holds the plan; the person asked for a new app name, not a new solution.

## Open questions

None
