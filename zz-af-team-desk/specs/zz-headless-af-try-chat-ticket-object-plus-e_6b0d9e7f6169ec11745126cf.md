---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz-headless-af-try: chat ticket object plus callable intake automation"
touches: [{"kind":"object","name":"zz_af_chat_ticket (fields title string name required, status string)"},{"kind":"automation","name":"zz af chat ticket intake (callable, inputs title; creates one record with status new; returns record id; saved as draft, never deployed)"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-11-30T16:04:15.688Z"
acceptedBy: {"clientId":"c819d58e-2d71-4b8e-b648-6e2c79e859e8"}
planIds: ["e_6b0d9e7f331ccc395ad94670"]
latestPlanId: "e_6b0d9e7f331ccc395ad94670"
planId: "e_6b0d9e7f331ccc395ad94670"
---
# zz-headless-af-try: chat ticket object plus callable intake automation

## Requested outcome
On ai-factory.engineering.unifyapps.com, in the existing solution zz-headless-af-try (e_6b0d8beb6e722b2130100d89), build exactly two new things and nothing else: a custom object zz_af_chat_ticket that holds chat tickets, and a draft callable automation that creates one ticket record from a title and returns its record id.

## Touches
- OBJECT · zz_af_chat_ticket (fields title string name required, status string) · new
- AUTOMATION · zz af chat ticket intake (callable, inputs title; creates one record with status new; returns record id; saved as draft, never deployed) · new

## Ready when
get_objects shows zz_af_chat_ticket with both fields title and status, and one test run of the automation with title hello completes and get_records on zz_af_chat_ticket shows one record.