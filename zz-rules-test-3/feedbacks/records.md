### 2026-12-02 · f03a97-app-agent-2 · unresolved

Bug: A builder that reads its knowledge sheets with the `$TC` CLI and then calls `apply_page_edits` with `$TC` is refused forever with "you have not been sent this page", because each `$TC` invocation is a fresh bridge process and the bridge's per-builder knowledge-token list (`lib/knowledge-tokens.mjs`) lives only for the life of that process.

Context: Tenant ai-factory.engineering.unifyapps.com, app zz-rules-test-3, page Hello. The task batch tells the builder to make every `get_app_builder_knowledge` call with `$TC` and to send `agent`. Four `$TC` knowledge reads returned the sheets with tokens (ai-editing/batch-edits, ai-editing/creating-blocks, concepts/blocks, blocks/stack, blocks/typography, concepts/appearance-styles), then two `$TC application-builder apply_page_edits` calls with the same `agent` were refused with `sheetsToRead` naming sheets that had just been read. `$HL` calls cannot fix it either: they are fresh connections too.

Where: UnifyApps Headless (scripts/tool-calls.mjs + scripts/mcp-bridge.mjs token list)

Evidence: `node scripts/tool-calls.mjs application-builder get_app_builder_knowledge '{"nodes":["blocks/stack","concepts/appearance-styles"],"agent":"f03a97-app-agent-2",...}'` then, in a separate process, `node scripts/tool-calls.mjs application-builder apply_page_edits '{...,"agent":"f03a97-app-agent-2","argsFile":...}'` → `{"ok":false,"error":"2 of 2 step(s) failed … this write needs pages you have not proved a read of"}` with `sheetsToRead:["blocks/stack","concepts/appearance-styles","concepts/blocks"]`. The same knowledge read and the same write sent from ONE `openTools()` process stored the batch unchanged: `{"ok":true,"created":[b_lma0O, b_ss2YF, b_TGVFF]}`.

Cause: Confirmed: the bridge keeps knowledge tokens in memory per process ("for the life of the bridge process, which is the Claude session"); a CLI `$TC` call starts and ends its own bridge, so a write in a later `$TC` call finds no list for the builder and is told to read the sheets again, which cannot help while every call is its own process.

Regression: Run the same knowledge read and the same `apply_page_edits` in two separate `node scripts/tool-calls.mjs` calls — the write is refused; run both inside one `openTools()` process — the write succeeds.
