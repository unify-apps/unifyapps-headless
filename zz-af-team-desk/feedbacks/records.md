### 2026-12-01 · 0cd1e0-graph-agent-1 · unresolved
Bug: suggest_context_graph_source_mapping fails with an internal error for a plain Storage entity source object.
Context: context-graph source 6b0eced16e722b21301b94f7, sourceObjectId 6b0ecedf6e722b21301b9556 (obj_wdeis zz_af_chat_ticket), destinationNodeId 6b0eceb8331ccc395ae32534.
Where: mcp-tool
Evidence: "GET /api/context-graph/sources/6b0eced16e722b21301b94f7/schema-mapping/automap failed with HTTP 500 Internal Server Error: Failed to auto map fields between 6b0ecedf6e722b21301b9556 and 6b0eceb8331ccc395ae32530" while map_context_graph_source_field succeeded three times on the same pair.
Cause: Unknown — next check: inspect the automap handler logs for the 500 on a Storage ENTITY object with STRING-only fields.
Regression: call suggest_context_graph_source_mapping on that source/object/node triple; it returns HTTP 500 instead of field pairs.

### 2026-12-01 · 0cd1e0-graph-agent-1 · unresolved
Bug: get_context_graph_source returns an empty object for a published source id.
Context: publish_context_graph_source for draft source 6b0eced16e722b21301b94f7 returned response.id 6b0ecf0189670720810cd4f6 with status SYNCING; get_context_graph_source on that published id returned {}.
Where: mcp-tool
Evidence: post-publish read returned the literal "{}" with no status, version or lastSyncTimeEpochMillis, so the documented post-publish read of status and last sync time could not be done.
Cause: Unknown — next check: read the published source id again after the sync finishes and see whether the record appears.
Regression: publish any source and immediately get_context_graph_source on the response id; it answers {} instead of the source record.

### 2026-12-01 · 0cd1e0-agent-builder-1 · unresolved
Bug: a bound context-graph search tool always fails at run time with "OpenCypher query requires an OpenCypher-backed graph for this customer".
Context: agent e_6b0ecf60331ccc395ae32ada (zz af ticket graph helper), tool e_6b0ecf676169ec11745b50d4 SearchContextGraph bound by bind_graph_search to graph 6b0ecea76169ec11745b4a67 (LIVE) and automation 6b0ecf109a36612d58ead4ef; two send_test_message runs.
Where: platform
Evidence: read_trace on caseIds e_6b0ecf6f9a36612d58eadb71 and e_6b0ecf8ef835f8665f6df633 shows the Tool node input cypherQuery "MATCH (v:Ticket) WHERE toLower(coalesce(v.priority, '')) CONTAINS 'high' RETURN count(v) AS ticketCount, labels(v) AS labels, v.modelId AS modelId" and output "Tool execution failed: the automation behind this tool failed: OpenCypher query requires an OpenCypher-backed graph for this customer"; the model then answered that the graph holds no answer.
Cause: Suspected: this tenant's context graph is not backed by an OpenCypher store, so the mdm_by_unifyapps execute-opencypher step refuses every query; get_context_graph_consumer_context returns status LIVE with node Ticket and _pr_ properties, so the binding and scope are correct.
Regression: bind_graph_search on any LIVE graph, then send_test_message a question that needs the tool; the tool returns that error instead of rows.
