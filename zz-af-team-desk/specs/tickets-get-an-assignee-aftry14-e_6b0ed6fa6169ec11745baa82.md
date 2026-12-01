---
nebula: 3
mode: "sonic"
format: "spec"
title: "Tickets get an assignee (aftry14)"
touches: [{"kind":"object","name":"zz_af_chat_ticket","id":"obj_wdeis"},{"kind":"automation","name":"zz af chat ticket intake","id":"6b0d9f2002888121f0f07753"},{"kind":"page","name":"Tickets","id":"e_6b0dac536169ec117451ddcf"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-01T14:17:30.277Z"
acceptedBy: {"clientId":"7f5fbbd1-1f13-40ef-8560-fdbf2b0c079f"}
planIds: ["e_6b0ed6fa89670720810d4ec2"]
latestPlanId: "e_6b0ed6fa89670720810d4ec2"
planId: "e_6b0ed6fa89670720810d4ec2"
---
# Tickets get an assignee (aftry14)

## Requested outcome
A chat ticket carries an assignee. The team desk can see who owns each ticket, the intake automation accepts an assignee when it is given and marks the ticket unassigned otherwise, and the Tickets page shows an Assignee column.

## Touches
- object · zz_af_chat_ticket · obj_wdeis
- automation · zz af chat ticket intake · 6b0d9f2002888121f0f07753
- page · Tickets · e_6b0dac536169ec117451ddcf

## Contract
- object · zz_af_chat_ticket: an existing ticket object with fields title, status and priority; this change adds a field named assignee of type text, optional, with no default.
- automation · zz af chat ticket intake: an existing intake automation that creates a ticket record from its trigger inputs; this change adds an optional input named assignee and maps it to the ticket's assignee field, storing the literal text unassigned when the input is empty.
- page · Tickets: the app zz-af-team-desk page that lists the tickets in a table; this change adds an Assignee column bound to the ticket's assignee field.
- job · Tickets: for support agents in the team desk, every day · answers which tickets are open; who owns each ticket · main action none · states loaded, empty, error · signals assignee changes where a ticket is assigned
- design · Tickets:
  - lead · ticket table: the list of tickets with a column for each ticket field, including Assignee · serves which tickets are open and who owns each ticket
  - support · page header: the page title and the table's toolbar · serves which tickets are open

## Ready when
The object zz_af_chat_ticket has the text field assignee; the automation zz af chat ticket intake takes an assignee input and stores unassigned when it is empty; the Tickets page lists an Assignee column reading the new field; the reviewer has read the page and reported its findings.
