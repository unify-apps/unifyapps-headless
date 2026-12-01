---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz af team helper agent and zz af team desk app"
touches: [{"kind":"ai-agent","name":"zz af team helper"},{"kind":"app","name":"zz af team desk"},{"kind":"page","name":"Tickets"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-11-30T16:59:34.088Z"
acceptedBy: {"clientId":"48646d2d-37c4-48e9-abe5-f1d564479748"}
planIds: ["e_6b0dab76331ccc395ad9ee58"]
latestPlanId: "e_6b0dab76331ccc395ad9ee58"
planId: "e_6b0dab76331ccc395ad9ee58"
---
# zz af team helper agent and zz af team desk app

## Requested outcome
Build two new things in solution zz-headless-af-try (e_6b0d8beb6e722b2130100d89) on ai-factory.engineering.unifyapps.com, and review the app page. Nothing is published or deployed.
1. An AI agent named "zz af team helper" whose instructions are "Answer questions about support tickets in one short paragraph." The model is the person's choice and is not given, so the agent builder must ask the person and wait for the answer before building. Proof: get_agent shows the name, the instructions and the chosen model.
2. A no-code app named "zz af team desk" with one page named "Tickets" that shows the records of object zz_af_chat_ticket (obj_wdeis) in a table with columns title and status. Draft only. Proof: the stored page configuration, read back, shows a table bound to that object.
3. A page review of the Tickets page read from its stored configuration, with a findings list carrying rule and evidence, or a pass.

## Touches
- ai-agent · zz af team helper · new
- app · zz af team desk · new
- page · Tickets · new

## Contract
- app look · zz af team desk: none because the request asks only for a draft table of ticket records and names no design direction
- job · Tickets: for the support team at their desks, several times a day · answers what tickets are waiting and what status each one has · main action none · states empty when the object has no records, loading while the table reads · signals none
- design · Tickets:
  - lead · Tickets table: the records of zz_af_chat_ticket in one table with the title column first and the status column beside it, filling the page · serves what tickets are waiting and what status each one has

## Ready when
- get_agent for zz af team helper returns the name, the instructions and the model the person chose.
- The stored page configuration of the Tickets page in zz af team desk, read back, shows a table bound to object obj_wdeis with columns title and status.
- The review of the Tickets page returns a findings list with rule and evidence, or a pass.
- Nothing was published and nothing was deployed.
