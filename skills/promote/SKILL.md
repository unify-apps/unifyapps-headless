---
name: promote
description: "Promotes a finished app, solution or set of assets out of this tenant, and never lets a bad changeset leave. Runs the app-config-review of each app, reviews the changeset closure, runs the promote gate (versionless automations, scratch and probe assets, records from objects holding credentials, codes or card data, secret-looking environment variables, test connections, the app reviews' verdicts and P0 security findings, a truncated dependency review), writes a report and stops when anything blocks; on a clean gate it saves the changeset through changeset-manager, runs the platform's secret scan on it, and only then moves it to a paired environment or builds the zip. Use when the person types /ua:promote, or asks to promote, release or ship a built app or solution, or for it as a checked zip."
allowed-tools: Bash(node:*), Agent, Read, Write, ToolSearch, AskUserQuestion, Artifact
---

# Promote

`/ua:promote [<app, solution or assets>] [to <environment> | zip]` takes what
was built here to the next place. It runs in this order, every time:

```
scope → app reviews → changeset review → gate ──block──▶ report, stop
                                              └─pass──▶ save draft → yes → secret scan ──blocked──▶ report, ask
                                                                                       └─clean──▶ move | zip → output
```

Run it in the main session, never inside a builder or a plan task: it asks
the person questions. Nothing on this tenant is written before the gate
passes, except the platform's own cached page report that the app review
refreshes. On a pass the draft is saved, so it shows in Settings → Change
Sets → Outbound before the person answers; a blocked changeset is never
saved.

`<plugin>` is the folder `${CLAUDE_PLUGIN_ROOT}` names, and `UnifyApps Headless`
is `node "<plugin>/scripts/ua.mjs"`.

## Steps

1. **Scope.** Read what to promote and where from the arguments or the
   request, exactly as [changeset-manager](../changeset-manager/SKILL.md)
   reads them: its `Find the assets` table and its `Choices` (destination,
   automation versions, records, type). With no arguments the scope is the
   open solution. Ask its Type question when the words name neither a
   destination nor a file. Make the run folder `promote/<YYYY-MM-DD-HHmm>`
   in local time.
2. **App reviews.** For each app in scope, run
   [app-config-review](../app-config-review/SKILL.md) steps 1 to 6 on the
   whole app (`Whole app`, no question), and keep each run folder it made
   (`reviews/<app id>/<time>`). Skip its step 7 and step 8. The promote
   report offers what to do next. When an app was reviewed in this session
   and has not changed since, reuse that run folder and say so.
3. **Changeset review.** Load the `changeset` tools and call
   `get_changeset_options`, as changeset-manager's Read order says, then
   `review_changeset` with every asset found. Write `<run>/plan.json`:
   `{ type, destination, truncated, stoppedAt, assets }`, where `assets` is
   the review's `assets` list as answered, plus `records` on each object
   the person chose records for. Never put a password in it.
4. **Gate.**

   ```bash
   node "<plugin>/skills/promote/scripts/gate.mjs" --plan <run>/plan.json --run <run> --app <app id>=<its review run folder> …
   ```

   Pass one `--app` for each app reviewed in step 2. The gate writes
   `<run>/report.md` and `<run>/gate.json` and prints the verdict. Exit 0 is
   a pass and exit 3 is a block. Exit 2 means `plan.json` is malformed:
   fix it and run the gate again.
5. **Block: report, fix, or stop.** On exit 3, show the blocking table from
   `report.md` in chat and give its path. Then, for each kind:
   - `no-version`: no question, because this is changeset-manager's own
     default. Read each automation's `deployed` flag with `search_assets`,
     set `version` to `LAST_DEPLOYED` when deployed and `LAST_SAVED` when
     not, say so in one line, and go back to step 3 with those versions
     given.
   - `scratch`, `sensitive-records`: these judge by name alone, so the
     person may keep an asset the name misjudged. Ask one AskUserQuestion
     with exactly these options:
     ```
     header:   Gate
     question: The promote gate blocked <n> assets by their names. What next?
     options:
       - label: Fix and re-check
         description: Drop the scratch assets, send the flagged objects with no records, then run the gate again.
       - label: Keep them
         description: You say why each one is fine; the reason goes in the report.
       - label: Stop here
         description: Keep the report; nothing is saved or sent.
     ```
     `Fix and re-check` changes only the plan, never the tenant. A
     `scratch` asset whose fix says another asset needs it cannot be
     dropped: offer `Keep them` or stop. `Keep them`: ask for the reason for
     each asset in the person's own words, never write one yourself, and
     run the gate again with one
     `--allow <kind>:<asset id>="<their reason>"` per asset. The report
     lists them under `Kept by the person`.
   - `app-review`, `app-security`, `not-reviewed`, `truncated`: never fixed
     here. Report them and stop. For an app's findings, offer
     app-config-review's own fix (its step 7) on that run folder. For a
     truncated review, name a smaller scope: one app, or a few automations.

   Only `scratch` and `sensitive-records` take `--allow`, and only with the
   person's reason. Every other block is never overridden: only a fix that
   makes the gate pass lets the promote go on.
6. **Pass: draft and question.** On exit 0, hand over to changeset-manager at its `Review`
   step, with the plan's assets and versions. Write the gate's warnings, one
   line each, above its manifest. Its rules stand unchanged: the draft
   saved and linked, the manifest in chat, its question copied verbatim,
   then `changeset confirm`. A `Change it` answer that changes the asset
   list goes back to step 3 of this skill, so the gate runs again before
   the draft is updated. A `Cancel` leaves the draft visible and ends with
   `Secret scan: not run`; ship it later with `/ua:promote` again, never a
   bare send, so the scan still runs.
7. **Secret scan, then move or zip.** A promote always runs the platform's
   secret scan, even on a tenant whose scan setting is off, and moves or
   exports only the scanned bundle:
   - MOVE: `send_changeset` with `scan: true`.
   - EXPORT: `export_changeset` with `scan: true`. This scans, publishes,
     and makes the scanned bundle the file. Without `scan: true`, the
     export endpoint and the tenant's export automation build the zip
     without scanning it: the standard `[DNT] Changeset Export and Notify`
     automation runs `exportChangesetFile`, which never scans.
   - When the tool's schema has no `scan` field, this tenant's tools cannot
     run the scan. Stop after the save, keep the draft, and report
     `Secret scan: not available on this tenant's tools`. Never send or
     export an unscanned promote.
   - `scanning`, `blocked` and every other result: follow changeset-manager's
     Move section as written, including its Secret scan question. For an
     export, each call it names is `export_changeset` with `scan: true`,
     plus its `rescan` or `overrideReason`.
   - An export already holding a file that was not scanned answers
     `invalid`: clone it and export the copy with `scan: true`.
8. **Output.** End with one line each:
   - the gate verdict and the path of `report.md`;
   - each app review's verdict and its `report.html` link;
   - the secret scan's result. For `PASSED_WITH_WARNINGS` or `OVERRIDDEN`,
     call `get_changeset` and add the findings count and each finding's
     asset and rule, never the matched text;
   - the changeset's id, status and link, from changeset-manager's report;
   - for an export, where to download the zip (changeset-manager's words,
     never the file or its link);
   - `Git backup: not taken`, with the gate's reason.

## Rules

- The gate runs on the exact asset list that is saved. Any change to the
  list after the gate means the gate runs again.
- Records from an object the gate marks sensitive leave the tenant only
  with the person's own reason, given at the gate and kept in the report.
- Every path given to the gate is inside the working folder; it refuses
  any other.
- `plan.json` and the report never hold a password, a cookie or a record's
  contents.
- Nothing here signs in to or writes the destination tenant.
