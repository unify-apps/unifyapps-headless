---
nebula: 3
specId: "e_6b0ece8489670720810cd1dd"
mode: "sonic"
title: "zz af ticket graph"
owner: {"clientId":"58df65a7-81e2-4a89-98cf-28dad9b44260","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"graph","name":"zz af ticket graph"},{"kind":"ai-agent","name":"zz af ticket graph helper"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "761f00eb-7852-4193-9484-de1099614370"
pageDesign: 2
createdAt: "2026-12-01T13:41:24.265Z"
runningAt: "2026-12-01T13:41:24.570Z"
runner: {"clientId":"58df65a7-81e2-4a89-98cf-28dad9b44260","email":"shailendra.singh@unifyapps.com","claudeSessionId":"aftry13"}
---
<!-- nebula:status -->
## Status
Finished. All tasks completed.
<!-- /nebula:status -->

## Plan

Goal: zz af ticket graph

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | graph | zz af ticket graph |  | done | 1 |
| t2 | ai-agent | zz af ticket graph helper | t1 | done | 1 |

### t1 · Build context graph zz af ticket graph over zz_af_chat_ticket

Body:
On tenant ai-factory.engineering.unifyapps.com, in solution zz-af-team-desk (e_6b0d8beb6e722b2130100d89), build the whole small context graph named exactly zz af ticket graph in this one task.
1. Create the graph with create_context_graph (name zz af ticket graph), then read it back with get_context_graph for its id, unifiedEntityModelId and version.
2. Publish it with publish_context_graph using the expectedVersion you just read, before any record is written.
3. Create exactly one node type named Ticket with create_context_graph_node: category core, properties title, status and priority as graph-queryable string properties, recordTitleFormat {{ mdm.field.title }}. No other node type and no edge type.
4. Add exactly one source over object zz_af_chat_ticket (obj_wdeis) with create_context_graph_source (the graph's own connection, graphId, appName). Use the graph's own mdm_by_unifyapps connection named zz af ticket graph UDM/Ontology Connection; do not hand-create a connection.
5. Set the source scope with configure_context_graph_source_scope to object zz_af_chat_ticket, all rows.
6. Set Discover &amp; Enrich mode none for the source, then map title, status and priority onto the Ticket node's properties.
7. Publish the source with publish_context_graph_source using the current expectedVersion.
8. Build the graph search automation in exactly the shape bind_graph_search verifies: a callable trigger with one string input cypherQuery, one mdm_by_unifyapps_execute_opencypher_query step on the graph's own connection with modelId equal to the graph id, query equal to the trigger's cypherQuery and skipRBAC false, and a return of that step's outputs; deploy it. This automation belongs to the graph build, not to a separate solution task.
Do not create an AI agent, do not publish anything after step 8, and do not delete anything. Report the graph id, the node id, the source id, the connection id and the search automation workflowId.

Proof: A live get_context_graph read by id shows name zz af ticket graph, one source over zz_af_chat_ticket, and node Ticket with the properties title, status and priority; the graph id and the search automation workflowId are reported.
Result IDs: {"entity":"6b0ecea76169ec11745b4a67","node":"6b0eceb8331ccc395ae32534","source":"6b0eced16e722b21301b94f7","connection":"6b0ecea79d2d4478ce0a3ccf","workflowId":"6b0ecf109a36612d58ead4ef"}
Read back: zz af ticket graph 6b0ecea76169ec11745b4a67: get_context_graph returned name "zz af ticket graph", unifiedEntityModelId "6b0ecea76169ec11745b4a67", status "LIVE", nodeCount 1, sourceCount 1, version 8
Read back: zz af ticket graph 6b0ecea76169ec11745b4a67: publish_context_graph returned before {status DRAFT, version 0} after {status LIVE, version 1}
Read back: Ticket 6b0eceb8331ccc395ae32534: get_context_graph_node returned name "Ticket", category "core", recordTitleFormat "{{ mdm.field.title }}", graphQueryableFields ["title","status","priority"], properties title/status/priority all type STRING graphQueryable true
Read back: zz af ticket graph source 6b0eced16e722b21301b94f7: search_context_graph_sources returned appName "storage_by_unifyapps", connectionId "6b0ecea79d2d4478ce0a3ccf", objectDiscoveryConfigRefs [{"displayName":"zz_af_chat_ticket","objectId":"obj_wdeis"}], version 6
Read back: zz af ticket graph source 6b0eced16e722b21301b94f7: publish_context_graph_source returned before {version 5} after {version 6} with response sourceStatus "SYNCING", graphVersion 8
Read back: zz af ticket graph source 6b0eced16e722b21301b94f7: get_context_graph_source_mappings returned one mapping to node 6b0eceb8331ccc395ae32534 with fields title-&gt;title, status-&gt;status, priority-&gt;priority and no edge mappings
Read back: zz af ticket graph source 6b0eced16e722b21301b94f7: configure_context_graph_source_discovery returned verified true, savedEntries discoveryEnabled false for obj_wdeis, enrichmentConfigsByConnectionObjectId {"obj_wdeis":[]}
Read back: zz af ticket graph search 6b0ecf109a36612d58ead4ef: search_workflows returned name "zz af ticket graph search", version 0, nodeCount 3, deployment status "DEPLOYED" deployedVersion 1
Read back: zz af ticket graph search 6b0ecf109a36612d58ead4ef: describe_callable_workflow returned parameters [{name cypherQuery, type string, required true}] and outputs [objects, success, errorMessage]
Read back: Ticket mapped properties show no records yet: list_context_graph_nodes returned Ticket 6b0eceb8331ccc395ae32534 recordCount 0
Unverified: Graph search automation run: deploy_workflow returned ok:true deployedVersion 1 but no run was triggered; the check that settles it is a callables_call_automation or send_test_message run and its trace.
Unverified: Source ingestion: publish_context_graph_source answered sourceStatus SYNCING and lastSyncTimeEpochMillis 0; the published source id 6b0ecf0189670720810cd4f6 read back {} and Ticket recordCount is 0. The check that settles it is get_context_graph_source on the published id after the sync finishes plus a Cypher MATCH on the Ticket label.
Unverified: Security: the graph consumer's user access (set_graph_agent_access / share_context_graph) is not set — needs the agent-builder's ai-agent task and, if the spec asks, the person.
Note: handover: graph id 6b0ecea76169ec11745b4a67, unifiedEntityModelId 6b0ecea76169ec11745b4a67, node Ticket id 6b0eceb8331ccc395ae32534 unifiedEntityId 6b0eceb8331ccc395ae32530, source id 6b0eced16e722b21301b94f7, graph's own connection id 6b0ecea79d2d4478ce0a3ccf, search automation workflowId 6b0ecf109a36612d58ead4ef, callable input cypherQuery; the consumer agent's bind_graph_search takes that workflowId.
Note: handover: source config id 6b0eced16e722b21301b94f7 and its published copy id 6b0ecf0189670720810cd4f6; the duplicate-name source object id is 6b0ecedf6e722b21301b9556.
Note: speed: ~190s and 26 context-graph calls for the whole graph (create, publish, node, source, scope, discovery, 3 field maps, settings, source publish, workflow save, deploy, read-backs).
Note: Change check: no existing entity was changed; the graph, its node, its source and the search automation were all created new in this run.
Note: Ripple: only this
Note: tool note: configure_context_graph_source_scope required a displayName per object; the first call was refused with "expected string, received undefined at objects[0].displayName" and the same call with displayName added succeeded.
Note: tool note: configure_context_graph_source_discovery refused expectedVersions {obj_wdeis:1} with VERSION_CHANGED "expected 1, found no version"; the same call with expectedVersions omitted succeeded and returned verified true.
Note: tool note: suggest_context_graph_source_mapping failed with HTTP 500 "Failed to auto map fields between 6b0ecedf6e722b21301b9556 and 6b0eceb8331ccc395ae32530"; the three field maps were written by hand with map_context_graph_source_field instead.
Note: tool note: get_context_graph_source on the published source id 6b0ecf0189670720810cd4f6 returned {} (empty object), so no status or last sync time could be read from the published copy.
Note: spec context for the router: the plan also names ai-agent "zz af ticket graph helper" as a separate task; this graph task did not create or publish it, and the graph itself carries no ai-agent.

### t2 · Create draft consumer agent zz af ticket graph helper over the graph

Body:
On tenant ai-factory.engineering.unifyapps.com, create one read-only consumer AI agent named exactly zz af ticket graph helper, over the context graph zz af ticket graph built by task t1.
Use create_agent with model e_c0d1be0c0000000000030033 ([Coding harness] Claude Haiku 4.5 (Vertex)) and minimal read-only instructions: answer short questions about support tickets from the graph zz af ticket graph using graph search, and say when the graph holds no answer.
Bind only the graph search with bind_graph_search, using the graph's explicit id reported by t1; give the agent the real node label Ticket and the property names title, status and priority in its instructions.
Put these query rules in the instructions: every RETURN includes labels(v) AS labels and v.modelId AS modelId; never match with an inline {prop: value} map, match the label then filter with WHERE toLower(coalesce(v.&lt;prop&gt;, '')) CONTAINS '&lt;text&gt;'; a question about what is missing (tickets with no status) is answered by a graph pattern with IS NULL or NOT EXISTS, never by searching a word from the question as a name.
Send one test message with send_test_message for the saved draft and keep its caseId; read it with read_trace. If the model returns an empty reply, pick another tool-calling model connection and say which one you used.
Keep the agent a DRAFT: do not call publish_agent, do not call deploy_agent, and do not delete anything. Report the agent id, the model id, the bound tool and the test caseId.

Proof: A live get_agent read by id shows model e_c0d1be0c0000000000030033, the graph search bound to the graph id, and published false.
Result IDs: {"entity":"e_6b0ecf60331ccc395ae32ada","model":"e_c0d1be0c0000000000030033","graphId":"6b0ecea76169ec11745b4a67","tool":"e_6b0ecf676169ec11745b50d4","automationId":"6b0ecf109a36612d58ead4ef","caseId":"e_6b0ecf6f9a36612d58eadb71"}
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: create_agent returned ok:true name "zz af ticket graph helper", agentType "ai-agent", version 1, published false, needsPublish true, readiness canRun true missing []
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: get_agent returned models runs/picksTask/answerGeneration all "e_c0d1be0c0000000000030033" ([Coding harness] Claude Haiku 4.5 (Vertex)), useAgentCore true, published false, readiness canRun true missing []
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: bind_graph_search returned toolId "e_6b0ecf676169ec11745b50d4", agentId "e_6b0ecf60331ccc395ae32ada", graphId "6b0ecea76169ec11745b4a67", automationId "6b0ecf109a36612d58ead4ef"
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: get_agent tools[0] returned id "e_6b0ecf676169ec11745b50d4", name "SearchContextGraph", description "Run an OpenCypher query against this context graph. Input: cypherQuery (string).", enabled true, topicId "GLOBAL", automationId "6b0ecf109a36612d58ead4ef"; counts.tools 1, counts.skills 0, counts.knowledge 0, counts.deployments 0
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: get_agent instructions contain the node label Ticket, properties title/status/priority, labels(v) AS labels and v.modelId AS modelId on every RETURN, the WHERE toLower(coalesce(v.&lt;prop&gt;, '')) CONTAINS rule with no inline {prop: value} map, and the IS NULL / NOT EXISTS rule for a missing-status question
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: send_test_message caseId e_6b0ecf6f9a36612d58eadb71 answered "The graph holds no answer for this question—the OpenCypher query tool is not available for this graph context." with pausedForTool true (not an empty reply)
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: read_trace caseId e_6b0ecf6f9a36612d58eadb71 shows the Tool node input cypherQuery "MATCH (v:Ticket) WHERE toLower(coalesce(v.priority, '')) CONTAINS 'high' RETURN count(v) AS ticketCount, labels(v) AS labels, v.modelId AS modelId" and output "Tool execution failed: the automation behind this tool failed: OpenCypher query requires an OpenCypher-backed graph for this customer"; the model call ran on claude-haiku-4-5-20251001 and called SearchContextGraph
Read back: zz af ticket graph helper e_6b0ecf60331ccc395ae32ada: get_context_graph_consumer_context graphId 6b0ecea76169ec11745b4a67 returned status "LIVE", complete true, node Ticket 6b0eceb8331ccc395ae32534 with properties title/_pr_title primaryKey, status/_pr_status, priority/_pr_priority
Unverified: design: not applicable (no page).
Unverified: Security: the agent's content filter and guardrails are not set — needs the person or an admin to configure them; no task asked for them and no tool here writes them beyond denied topics.
Unverified: Runtime answer from the graph: the bound SearchContextGraph tool fails on this tenant with "OpenCypher query requires an OpenCypher-backed graph for this customer", so no ticket rows were returned in this run. Settled by: a tenant where the context graph is OpenCypher-backed, or a platform fix, then one send_test_message and read_trace showing rows.
Note: handover: the bound graph search on this tenant cannot return rows — read_trace of caseId e_6b0ecf6f9a36612d58eadb71 shows the Tool node output "Tool execution failed: the automation behind this tool failed: OpenCypher query requires an OpenCypher-backed graph for this customer". Any consumer that must answer from the graph needs an OpenCypher-backed graph on this tenant.
Note: speed: 10 tool calls, about 4 minutes (one create, one bind, two live get_agent reads, one consumer-context read, one test message plus a second on the missing-status question, two read_trace reads).
Note: feedback:
Bug: a bound context-graph search tool always fails at run time with "OpenCypher query requires an OpenCypher-backed graph for this customer".
Context: agent e_6b0ecf60331ccc395ae32ada (zz af ticket graph helper), tool e_6b0ecf676169ec11745b50d4 SearchContextGraph bound by bind_graph_search to graph 6b0ecea76169ec11745b4a67 (LIVE) and automation 6b0ecf109a36612d58ead4ef; two send_test_message runs.
Where: platform
Evidence: read_trace on caseIds e_6b0ecf6f9a36612d58eadb71 and e_6b0ecf8ef835f8665f6df633 shows the Tool node input cypherQuery "MATCH (v:Ticket) WHERE toLower(coalesce(v.priority, '')) CONTAINS 'high' RETURN count(v) AS ticketCount, labels(v) AS labels, v.modelId AS modelId" and output "Tool execution failed: the automation behind this tool failed: OpenCypher query requires an OpenCypher-backed graph for this customer"; the model then answered that the graph holds no answer.
Cause: Suspected: this tenant's context graph is not backed by an OpenCypher store, so the mdm_by_unifyapps execute-opencypher step refuses every query; get_context_graph_consumer_context returns status LIVE with node Ticket and _pr_ properties, so the binding and scope are correct.
Regression: bind_graph_search on any LIVE graph, then send_test_message a question that needs the tool; the tool returns that error instead of rows.

