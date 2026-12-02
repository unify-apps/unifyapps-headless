# zz-rules-test-3 — final report

Tenant: ai-factory.engineering.unifyapps.com (uat)
Solution: zz-rules-test-3 · e_6b103175331ccc395af03143
Spec: e_6b103283331ccc395af03a92 · Plan: e_6b103283331ccc395af03a97 — status implemented, 3 of 3 tasks done, 0 failed, 0 skipped.

Kind settled: no-code app (page builder, config only). Source: the person's own answer to my question, before planning.

## What was built
- **app `zz-rules-test-3`** — id/interfaceId `zz-rules-test-3` (entity type `e_interface`), appType WEB, mode config (no-code), access PRIVATE. Built by zz-headless-app-builder (f03a97-app-agent-1, task t1). Read back with create_app + get_app_overview + get_page_paths + list_interface_versions (published versions `[]`).
  - Builder: https://ai-factory.engineering.unifyapps.com/p/0/interfaces/zz-rules-test-3/builder
- **page `Hello`** — pageId `e_6b10333589670720811bc46f`, slug `hello`, address /hello. Built by zz-headless-app-builder (f03a97-app-agent-2, task t2).
  - Blocks: root Stack `b_lma0O` (helloContent) → heading Typography `b_ss2YF` text "Rules test" (display-md, bold) · text Typography `b_TGVFF` text "This is a simple test page, built to check that the rules are honoured."
  - Only other page in the app is the platform's own global page `e_global_zz-rules-test-3`. No second page.
- **page review of `Hello`** — reviewer f03a97-page-reviewer-1 (task t3): verdict **pass**, all seven qualities pass, no findings. Two ua-browser shots at 1680 and 1440 px show the heading and the one line, nothing else of substance; no data-bound component, no object-backed list, no form, no image.

## Rules the person gave — all honoured
- no objects: none created (app dataSourceCount 0).
- no automations: none created.
- no connectors: none created.
- nothing published / deployed: `list_interface_versions kind=published` returned `versions: []` before and after; the app is unpublished.
- nothing deleted: no delete call was made; nothing renamed.

## Unverified
- The page is unpublished by design, so nothing was checked on a published app. The preview shots are the only live evidence of rendering.
- Two independent members reported a cache-refresh warning from `plan report`: "Could not refresh the local copy of Hello (t2/t3): Page Hello is not in app zz-rules-test-3", although the page is live in the app (get_page_paths, preview shots and cache outline all show it). The recorded task results are unaffected; the local cache copy of the page is stale/unresolved.

## Problems hit (plugin / platform)
1. **$TC per-process knowledge tokens (plugin).** A builder reading knowledge sheets with one `$TC` call and then writing with a second `$TC` call is refused with "you have not been sent this page": each `tool-calls.mjs` invocation is its own bridge process and the builder's knowledge-token list lives only for that process. The app builder worked around it by doing the read and the write inside one `openTools()` process. Recorded in the plan's feedback notes (Confirmed cause).
2. **get_app_overview on a missing app** answered HTTP 500 "not found" instead of a clean not-found — cost one read before create_app.
3. **plan report cache refresh warning** about page Hello (see Unverified), repeated on both t2 and t3 reports.
4. **Plan authoring friction (mine, resolved):** `plan propose` refused the spec until the Touches kinds were the schema's own (`app`, `page` — not `PAGE-LAYOUT`), an `app look ·` line was present, a `job ·` line and `design ·` block existed for the page, the app task carried `entity.id`, and a page-review task depended on the page task. Each refusal named exactly what was missing.
5. **Best-practice audit** of page Hello: 98/100 (156/157 checks); the one failing check is CHECK_88 "All pages should have a document title set" — a page-settings key outside this task's ask, left as-is on purpose.

## Files
Members saw the same files I wrote: the batch files, the kit file (`/sandbox/workspace/zz-rules-test-3/.sessions/zzr3/work/kit-app.txt`) and the solution folder were readable to all three members (each said so in its reply).
- spec: .sessions/zzr3/work/spec.md
- tasks: .sessions/zzr3/work/tasks.json
- kit: .sessions/zzr3/work/kit-app.txt
- sent batches: .sessions/zzr3/work/sent.txt
- member reports: .sessions/zzr3/batches/*.report.json