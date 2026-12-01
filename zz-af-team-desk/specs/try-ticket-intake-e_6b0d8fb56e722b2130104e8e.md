---
nebula: 3
mode: "sonic"
format: "spec"
title: "Try ticket intake"
touches: [{"kind":"object","name":"zz_af_try_ticket"},{"kind":"automation","name":"zz af try ticket intake"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-11-30T15:01:09.458Z"
acceptedBy: {"clientId":"4fd13c4c-e50a-44b4-90d7-87e925633d49"}
planIds: ["e_6b0d8fb56169ec1174503900"]
latestPlanId: "e_6b0d8fb56169ec1174503900"
planId: "e_6b0d8fb56169ec1174503900"
---
# Try ticket intake

## Requested outcome
A caller gives the automation zz af try ticket intake a title. It writes one record into the object zz_af_try_ticket with that title and status new.

## Touches
- object · zz_af_try_ticket · new
- automation · zz af try ticket intake · new

## Ready when
- The object zz_af_try_ticket exists with a text field title and a text field status.
- One test run of zz af try ticket intake with a title leaves one record in zz_af_try_ticket whose status is new.
