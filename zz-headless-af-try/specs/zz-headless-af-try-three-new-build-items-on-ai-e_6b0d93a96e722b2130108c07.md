---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-headless-af-try: three new build items on ai-factory.engineering.unifyapps.com"
touches: [{"kind":"object","name":"zz_af_team_ticket (plural zz_af_team_tickets)"},{"kind":"automation","name":"zz af team echo"},{"kind":"automation","name":"zz af team ticket intake"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-11-30T15:18:01.075Z"
acceptedBy: {"clientId":"3e20066e-215a-4dbc-8fc9-e99c674fd663"}
planIds: ["e_6b0d93a96e722b2130108c0d"]
latestPlanId: "e_6b0d93a96e722b2130108c0d"
planId: "e_6b0d93a96e722b2130108c0d"
---
# zz-headless-af-try: three new build items on ai-factory.engineering.unifyapps.com

## Requested outcome
Build exactly three new things in solution e_6b0d8beb6e722b2130100d89 on the tenant host in UA_HOST, nothing else:
an object that holds team tickets, a callable echo automation that returns the title it is given, and a callable
intake automation that creates one ticket record and returns its record id. All automations stay drafts, nothing is deployed.

## Touches
- OBJECT · zz_af_team_ticket (plural zz_af_team_tickets) · new
- AUTOMATION · zz af team echo · new
- AUTOMATION · zz af team ticket intake · new

## Ready when
- get_objects shows object zz_af_team_ticket with fields title (string, name field, required) and status (string).
- one test run of zz af team echo with title hello completes and returns hello in the result field echo.
- one test run of zz af team ticket intake with title hello completes, and get_records on zz_af_team_ticket shows one record.
