---
nebula: 3
mode: "sonic"
format: "spec"
title: "Fix Tickets page error state and row selection in zz af team desk"
touches: [{"kind":"page","name":"Tickets","id":"e_6b0dac536169ec117451ddcf"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-11-30T22:34:15.985Z"
acceptedBy: {"clientId":"bc726775-17a5-4a20-b089-f73f8e273b32"}
planIds: ["e_6b0df9e86e722b213014a474"]
latestPlanId: "e_6b0df9e86e722b213014a474"
planId: "e_6b0df9e86e722b213014a474"
---
# Fix Tickets page error state and row selection in zz af team desk

## Requested outcome
The Tickets page (page id e_6b0dac536169ec117451ddcf) in app "zz af team desk" (zz-af-team-desk) shows a short error message when its data source ticketsFetch fails, instead of leaving an empty body under the heading. The table no longer offers row selection, since nothing uses a selected row. Only this page changes; the draft is never published.

## Touches
- page · Tickets · e_6b0dac536169ec117451ddcf

## Contract

### page · Tickets
The team's ticket list, read from the zz_af_chat_ticket object through the ticketsFetch data source. This change only fixes its failure state and its row selection.
- job · Tickets: for the support team, on the web app, when they open the desk · answers which tickets are waiting; what state each one is in · main action none, the page only reads · states loading, loaded, empty, error · signals none
- design · Tickets:
  - lead · heading: the page title over the list · serves knowing which screen this is
  - lead · ticket list: the paged table of tickets, its loading state, its empty message and its error message · serves reading which tickets are waiting and their state

## Ready when
The stored page configuration, read back from the tenant, shows a block bound to the ticketsFetch error state with a short message, and the table's row selection set to NONE, with the page's other blocks, data source and paging unchanged and the page still a draft (not published).
