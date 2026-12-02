# Feedback records

### 2026-12-02 · 692b70-code-app-agent-1 · unresolved

Bug: The engine-hosted preview of a freshly built code app intermittently answers `[UAFetchError] forbidden application datasource` for an app dataSource that is otherwise healthy, and the app renders its error state.

Context: Operation — `push_code_patch` of a new code app (`app-c6c0537531b9`, zz-bakery-test-shop) that reads records through the five `storage_by_unifyapps` dataSources from `create_code_app_data_sources`. Only the app's own dataSources are used; none is unprovisioned and none was deleted. The datasource id in each error is the run's own execution id, not a datasource id, so the message names nothing to act on.

Where: `platform`

Evidence: The preview route `https://ai-factory.engineering.unifyapps.com/agent-api/preview/b/app-c6c0537531b9/main/` loads, then on some loads shows `We could not load the catalog` with `[UAFetchError] forbidden application datasource https://ai-factory.engineering.unifyapps.com/api/workflow/execute/node : [<uuid>]`; on other loads the same route renders the rows correctly. Console shows `[ERROR] Failed to load resource: the server responded with a status of 500 () @ .../api/workflow/execute/node` (twice). `application-builder run_data_source` with the same `dataSourceId` (`e_6b103ae46169ec11746939cd`) and the same inputs answers `ok: true` with `total: 7` and seven product rows, so the source itself resolves.

Cause: Unknown — next check: read the platform's request/response log for the failing `POST /api/workflow/execute/node` execution id (`d1fc783b-…`, `34e704a8-…`, `0f6dbbf1-…`) and compare the `x-ua-app-auth-token` and interface context it arrived with against the succeeding one; the preview bakes `VITE_APP_AUTH_TOKEN` at build time, so a preview build that lands between two engine builds may present a stale token.

Regression: Load the preview route 5 times in a row; before a fix, at least one load must show the error state with a fresh `forbidden application datasource` line while `run_data_source` on `e_6b103ae46169ec11746939cd` keeps answering 7 rows; after a fix, every load renders the rows.

### 2026-12-02 · 692b70-code-app-agent-1 · resolved

Bug: `push_code_patch` returned `reason: busy` ("another call on this held branch is still running") on a branch this same session held, then after the wait the same push answered `reason: already_committed` — the first call had in fact committed.

Context: Operation — `push_code_patch {appId, holdId, message, localPath}` on a branch held by this session (`heldByYou: true`, `holdId` correct). The first call was made while the branch was held by this session and had no other writer: the "other call" was the same call's own in-flight engine build, whose HTTP answer had been lost (the call before it had already died with `Tenant MCP returned HTTP 504` at `mcp-bridge.mjs:1146`).

Where: `mcp-tool`

Evidence: Call 1 (pub earlier) hung and the bridge exited with `UaError: Tenant MCP returned HTTP 504`; call 2 answered `{ok:false, reason:"busy", error:"another call on this held branch is still running; wait for its answer, then call again", changed:"nothing"}`; call 3, the same input after ~2 minutes, answered `{ok:false, reason:"already_committed", error:"every line of this patch is already on the branch: an earlier push of it was committed. Nothing was changed; pull to bring your copy up to it"}`; `get_branch_codebase` then reported `previousHead: c270c047…, head: f03e5a36…` with all 16 files as `changedFiles`. Expected versus actual: a push whose answer was lost should report it as unknown/`already_committed` on the first retry, rather than `busy` blaming another writer on a branch `get_code_app` shows as `heldByYou: true`.

Cause: Confirmed: the `busy` refusal is raised for the caller's own in-flight push (the branch is held by this session and `get_code_app` reports no other holder), so `busy` is indistinguishable from a genuine second writer. The retry ladder is documented — a `busy` is not in the list of reasons that say "read what landed first", so the natural next step is to send the same call again.

Regression: Hold a branch, send one `push_code_patch`, let its HTTP answer be lost, then send the same input again — before a fix the second answer is `busy` on a branch nobody else holds; after a fix it is `already_committed` (or the push is joined to the in-flight one) so the caller is told to pull.
