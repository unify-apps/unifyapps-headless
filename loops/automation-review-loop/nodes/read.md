# read

**Job.** Save what the review reads and run the scripted rules: the automation, each automation it calls, the
product's Best Practice Check, the recent runs, the APIs that run it, its objects' indexes and the node timing of its
last finished runs. Every call is a read.

## Do

1. **The automation.** The piece's `target` in `R/scope.json` is `automation:<name or id>` (the solution holds it) or
   `automation-id:<id>` (it does not). For a name, read its id:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf "<name>" --json` answers `automation.id`.
2. **The folder.** From the solution folder, make `RUN`:
   `reviews/automation/<automation id>/<YYYY-MM-DD-HHmm>` in local time. A second piece of this run for the same
   automation does not exist: the scope gives each automation one piece.
3. **Fetch.** From the solution folder:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/automation-review/scripts/fetch.mjs" <automation id> --out "RUN"
   ```

   It reads with this folder's sign-in and only from this folder's tenant. A read that fails is listed under
   `NOT VERIFIED`, and the others still run.
4. **Review.**

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/skills/automation-review/scripts/review.mjs" "RUN" --json "RUN/review.json" > "RUN/script.txt"
   ```

   `RUN/script.txt` holds the verdict, the findings, the `Performance` block (performance findings and the slowest steps,
when there is timing), the `Needs a read` list and the `Not verified` list as printed.
5. Say in one line: `<name>: scripts say <verdict> (<n> critical, <n> high, <n> medium, <n> low), <n> lines need a read`.
6. Write the proof `R/<piece>/proofs/read.json`.

## Done when

```json
{ "run": "<full path of RUN>", "automation": "<id>", "name": "<its name>", "verdict": "<the scripts' verdict>", "counts": { "critical": 0, "high": 0, "medium": 0, "low": 0 }, "needsRead": 0, "callees": 0 }
```

`verdict`, `counts` and `needsRead` come from `RUN/review.json`; `callees` from the fetch script's `saved:` line.

## If it fails

- The fetch script exits 1 (it could not start: no sign-in, or the link is on another tenant) or 2 (the automation
  could not be read: gone, or this sign-in cannot see it): write `R/<piece>/proofs/read.json` as
  `{ "skipped": true, "why": "<its message>" }`, then the same skipped proof for `judge`, and go on to finish: the
  piece's summary says the automation was not reviewed and why. Other pieces go on.
- The review script fails: show its message once, and retry once. A second failure is the same skipped proofs.

## Know this

- Several automation pieces are read one after another here; each takes a few seconds. Their judging runs side by
  side, in the background, at the judge step.
- Pieces of other loops (an app's critic) do their own before-yes steps in the same phase: this step asks nothing.

## Do not

- Do not open the automation in a builder, test-run it or change it.
- Do not put a secret's value in the proof or the chat, even when the definition holds one.
