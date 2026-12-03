---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-skills-test — a Team page in a no-code app"
touches: [{"kind":"app","name":"zz-skills-test"},{"kind":"page","name":"Team"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-03T10:01:50.171Z"
acceptedBy: {"clientId":"f7e9c89f-3ba5-4edb-8206-9fa1afc9cb05"}
planIds: ["e_6b113e0e6169ec1174728afd"]
latestPlanId: "e_6b113e0e6169ec1174728afd"
planId: "e_6b113e0e6169ec1174728afd"
---
# zz-skills-test — a Team page in a no-code app

## Requested outcome
A person on the tenant opens a small no-code app, zz-skills-test, and lands on one page named Team. The page has a heading and one line of help text, then a list of five people, each row with a name, a role and a status tag, and an icon button that shows a toast with that person's name. The five people are sample rows kept inside the page, so the app needs no object and no automation. The person asked for the page to be reviewed once it is built, and for nothing to be published or deleted.

## Touches
- app · zz-skills-test · new
- page · Team · new

## Contract
- app look · zz-skills-test: a team roster's own world, kraft tags on a workshop pegboard · light because the team checks it at a desk in daylight · use daily because the team looks at it most mornings to see who is free · primary #2F6E63 / #3E8579 / #234F47 · page #F7F6F3 · surface #FFFFFF / #EFEDE7 · text #1F2422 / #5E6560 · borders #DCD9D2 / #EAE8E2 · status #2F6E4F / #8A5A12 / #9B3B34 · font Manrope (calm, exact, warm) · type 13 / 15 / 18 / 24 / 30 · weights 400 / 600 · radius 6px / 10px / 14px · compact · gaps 8 inside / 24 between · groups open sections on the page colour, ruled by hairline borders · depth flat, borders only · icons one line set, 1.5px stroke, 16 and 20px · bold the status tag as the only colour in each row, one tag per person · motion none because it is a daily tool · brand none named · not white cards with a blue button on each because that fits any admin app · leads the roster and each person's status; steps back the help text and the row button
- job · Team: for anyone on the tenant who needs to know who is who, at their desk, a few times a week · answers who is on the team and what they do?; who is free right now? · main action show a person's name in a toast from their row · states nothing to show, loading, could not load · signals status tag: available reads success, busy reads warning, away is the quiet state
- design · Team:
  - lead · Team heading: the page title Team with one line of help text under it that says who is on the team, what they do and whether they are free · serves the page's purpose
  - lead · Team roster: one ruled row per person, the name, the role beneath it, the status tag, and an icon button at the end of the row that shows the person's name in a toast · serves answers 1 and 2, main action
  - quiet · Nothing to show: a short line that the team list is empty, in place of the roster · serves states
  - quiet · Loading: skeleton rows where the roster sits · serves states
  - quiet · Could not load: a line with the reason and a Retry, in place of the roster · serves states
- Page address /team, set as the app's default page.
- The page holds its five sample rows itself: Ada Lovelace, Process Analyst, available; Grace Hopper, Systems Lead, busy; Alan Turing, Data Scientist, away; Katherine Johnson, Delivery Manager, available; Linus Torvalds, Platform Engineer, busy. The status tag stores and shows the plain words available, busy and away.

## Proof
| entity | read-back | expected line |
|---|---|---|
| app | get_app_overview · get_app_theme | the app zz-skills-test with the look stored and read back |
| page | get_page_outlines · get_blocks | the Team page with its heading, help line, roster with five rows and their status tags and row buttons [visual] |

## Ready when
- The app zz-skills-test opens on one page named Team with a heading and one line of help text.
- The Team page shows five people, each row with a name, a role and a status tag.
- The icon button on each row shows a toast that reads that person's name.
- The page keeps its five sample rows inside the page, and this solution holds no new object and no new automation.
- The Team page has been reviewed once, with its two pictures judged against its job.

## Business rules
- No object, no automation, no connection and no record is created by this change; the sample rows live in the page.
- The app is PRIVATE, the platform default for a new app.
- The roster keeps its empty, loading and failed states, so the page is readable before its rows arrive.

## Not proven when done
No publish is asked for, so nothing proves the page on a published address.

## Open questions
None

## Assumptions
- Check this: the kind is a no-code app, taken from the person's own words ("Kind: no-code app"); the platform default for a new app would have been a code app.
- Check this: the app id is zz-skills-test and the page address is /team, both taken from the names the person gave.
- Check this: the five names, roles and statuses are sample rows I wrote, because the request gave no names; they are fictional.
- The app look is my own decision, since the request named no brand, colour or font.
- The app is PRIVATE, the default for a new app.
- The roster carries a loading skeleton, an empty line and a failed line with Retry, as the list defaults ask.
