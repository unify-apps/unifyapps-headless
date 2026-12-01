---
nebula: 3
mode: "sonic"
format: "spec"
title: "Tickets get a priority"
touches: [{"kind":"object","name":"zz_af_chat_ticket","id":"obj_wdeis"},{"kind":"automation","name":"zz af chat ticket intake","id":"6b0d9f2002888121f0f07753"},{"kind":"page","name":"Tickets","id":"e_6b0dac536169ec117451ddcf"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-01T12:08:30.127Z"
acceptedBy: {"clientId":"d5ebc506-6d4a-4a5f-a079-cb1763eb7a46"}
planIds: ["e_6b0eb8be6e722b21301a75ac"]
latestPlanId: "e_6b0eb8be6e722b21301a75ac"
planId: "e_6b0eb8be6e722b21301a75ac"
---
# Tickets get a priority

## Requested outcome
A person reading the Tickets page in the app zz af team desk can see how urgent each ticket is, and a caller of the intake automation can say how urgent a new ticket is. Today the ticket object holds only a title and a status, so nothing tells a low ticket from a high one. When this is done a record of that object carries a priority of low, medium or high, the page shows it as a column beside the title and the status, and a call that sends no priority stores medium.

## Touches
- object · zz_af_chat_ticket · obj_wdeis
- automation · zz af chat ticket intake · 6b0d9f2002888121f0f07753
- page · Tickets · e_6b0dac536169ec117451ddcf

## Contract

### object · zz_af_chat_ticket
The ticket object the Tickets page reads and the intake automation writes.
- Holds: title (string, required, the record's name field), status (string), and the new priority (string, single-select, not required)
- priority codes: `low` "Low", `medium` "Medium", `high` "High"
- Unchanged: title and status keep their types and their rules, and title stays required and stays the name field

### automation · zz af chat ticket intake
The callable intake that creates one ticket record per call.
- Runs when: a caller calls it
- Inputs: title (string, required, unchanged) and the new priority (string, not required, one of low, medium or high)
- Returns: recordId, unchanged
- If a call sends no priority: the record it creates carries the priority `medium`

### page · Tickets
The team's ticket list, read from the object zz_af_chat_ticket through its data source ticketsFetch.
- job · Tickets: for the support team, on the web app, when they open the desk · answers which tickets are waiting; how urgent each one is · main action none, the page only reads · states loading, loaded, empty, error · signals the priority of each row, which changes when a new ticket is written
- design · Tickets:
  - lead · heading: the page title over the list · serves knowing which screen this is
  - lead · ticket list: the paged table of tickets with its title, status and priority columns, its loading state, its empty message and its error message · serves reading which tickets are waiting and how urgent each one is

## Ready when
- The Tickets page shows a Priority column beside its Title and Status columns, and that column reads the record's priority field.
- The object zz_af_chat_ticket holds a priority of low, medium or high on a record.
- A call of zz af chat ticket intake that sends no priority stores `medium`.
- The reviewer judged the page from its two shots and its review is recorded on this plan.
- Nothing is deployed and nothing is published.
