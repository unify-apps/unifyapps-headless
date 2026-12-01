---
nebula: 3
mode: "sonic"
format: "spec"
title: "zz af ticket graph"
touches: [{"kind":"graph","name":"zz af ticket graph"},{"kind":"ai-agent","name":"zz af ticket graph helper"}]
askBeforeDeploy: true
releaseYes: []
acceptedAt: "2026-12-01T13:41:24.088Z"
acceptedBy: {"clientId":"58df65a7-81e2-4a89-98cf-28dad9b44260"}
planIds: ["e_6b0ece8489670720810cd1e0"]
latestPlanId: "e_6b0ece8489670720810cd1e0"
planId: "e_6b0ece8489670720810cd1e0"
---
# zz af ticket graph

## Requested outcome
One small context graph named "zz af ticket graph" on tenant ai-factory.engineering.unifyapps.com, inside solution zz-af-team-desk (e_6b0d8beb6e722b2130100d89). The graph holds the tickets of object zz_af_chat_ticket with three fields: title, status and priority. A small read-only consumer agent, "zz af ticket graph helper", answers simple questions about those tickets from the graph. Nothing is published for the consumer: it stays a draft. No deletes.

## Scope
A new context graph with one source over object zz_af_chat_ticket (obj_wdeis), and one new AI agent as the graph's consumer. No app, no page, no automation of our own, no publish of the agent.

## Touches
- graph · zz af ticket graph · new
- ai-agent · zz af ticket graph helper · new

## Current state (READ)
| entity | id | read | fact the plan depends on | READ / INFERRED |
|---|---|---|---|---|
| zz_af_chat_ticket | obj_wdeis | object get_objects parts fields | fields title, status, priority; required: title; version 1 | READ |
| zz af team helper | e_6b0dae83331ccc395ada16f2 | get_agent | runs model e_c0d1be0c0000000000030033 ([Coding harness] Claude Haiku 4.5 (Vertex)), draft | READ |

## Contract
### graph · zz af ticket graph
Holds the tickets of object zz_af_chat_ticket with title, status and priority, so a consumer can answer simple ticket questions.

### ai-agent · zz af ticket graph helper
Read-only Q&A agent over the graph, on model e_c0d1be0c0000000000030033 (Claude Haiku 4.5), kept as a draft.

### Context graph
#### Acceptance questions
| Key | Question |
|---|---|
| Q1 | How many tickets have priority high? |
| Q2 | What is the status of the ticket with a given title? |
| Q3 | Which tickets have no status set? |

#### Nodes
| Node | Key | Loaded by | Ref |
|---|---|---|---|
| Ticket | title | sourceObject | zz_af_chat_ticket |

#### Edges
| Edge | From | To | Needed for | Attributes | Created |
|---|---|---|---|---|---|

#### Node settings
| Node | Category | Enable permissions | SCD2 | Auditable | Colour | Tags |
|---|---|---|---|---|---|---|
| Ticket | core | no | no | no | — | — |

#### Rules
| Node | Survivorship | Match rule | Data quality |
|---|---|---|---|

#### Source objects
| Object | Discover & Enrich | Discoverer | Enricher | Scope |
|---|---|---|---|---|
| zz_af_chat_ticket | none | — | — | all rows |

## Business rules
The graph holds only the tickets of zz_af_chat_ticket and only the fields title, status and priority. One source, one node, no edges. The graph is published as part of building it, as the platform's build order requires before records reach the graph. The consumer agent stays a draft: no publish, no deploy. Nothing is deleted.

## Proof
| entity | read-back | expected line |
|---|---|---|
| zz af ticket graph | get_context_graph by id | name zz af ticket graph, one source over zz_af_chat_ticket, node Ticket with properties title, status, priority |
| zz af ticket graph helper | get_agent by id | model e_c0d1be0c0000000000030033, graph search bound, published false |

## Ready when
- The context graph zz af ticket graph exists with its one source over zz_af_chat_ticket and can answer the three acceptance questions.
- The consumer agent zz af ticket graph helper is configured as a draft over the graph.

## Not proven when done
That a synced record set is complete: no sync schedule was set, so the graph holds whatever the first sync loaded.

## Open questions
None
