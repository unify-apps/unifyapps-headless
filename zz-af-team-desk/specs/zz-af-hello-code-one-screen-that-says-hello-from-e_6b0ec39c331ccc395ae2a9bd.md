---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz af hello code — one screen that says Hello from the team"
touches: [{"kind":"code-app","name":"zz af hello code"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-01T12:54:52.782Z"
acceptedBy: {"clientId":"f1bd6833-602d-45ee-8907-3e62ed41fc71"}
planIds: ["e_6b0ec39d89670720810c3ca5"]
latestPlanId: "e_6b0ec39d89670720810c3ca5"
planId: "e_6b0ec39d89670720810c3ca5"
---
# zz af hello code — one screen that says Hello from the team

## Requested outcome
The solution gets one small code app named zz af hello code. It has one screen, and the
screen shows the words Hello from the team. Nothing is published and nothing is deleted.
The app is built from a local checkout, its source is committed as one push, and the commit
is read back so the app id and the commit are known.

## Touches
- code-app · zz af hello code · new

## Contract
- code-app · create · zz af hello code: one app, one screen, the screen shows exactly the
  words Hello from the team; no other screen, no records, no automations.

## Business rules
- The screen shows the words Hello from the team as its whole visible content.
- The app is created from Code Builder's own template and stays on its default branch.
- The change is one commit on one push, read back from the app's head.
- Nothing is published and nothing is deleted.

## Ready when
- The app zz af hello code exists on the tenant and answers its own app id.
- A read-back shows the app's head commit as the commit this task pushed.
- The screen shows the words Hello from the team.

## Assumptions
- Check this: the app is a code app (a React app Code Builder keeps in git), built by the
  code app builder, because the request says code app.
- Check this: no publish, because the request says no publish.
