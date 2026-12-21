# scope

**Job.** Find what the ask is about, give each thing to the loop that reviews its kind as a piece, and write the
run in `R/scope.json` with `"frontDoor": "review-loop"`: an app to its critic loop, an automation to
`automation-review-loop`, and beside each app the automations its pages call. The router is
`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target`; it names the loop, never you.

## Do

1. **Read** `R/intake/brief.md`, then the kind table in [which loop](../../../loop-kit/rules/which-loop.md).
2. **The whole solution.** When the ask names the solution itself (its link, id or name, or says "the solution" or
   "everything"), the things are every app `R/solution.json` holds: run steps 3 and 4 once per app.
3. **Ask the router**, once per thing the ask names:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the thing, in the brief's words>" --verb review --kind <kind> --json`,
   with `<kind>` one of that table's names, and `--app` for an app as the table says. It answers `target`, the
   entity when one is cached (`id`, `name`), and `command`.
4. **Read the answer.**
   - `command` is a critic loop, `app-design-critic-loop` (a web app or a Code Builder app) or
     `native-design-critic-loop` (a mobile app): a piece.
   - `command` is `automation-review-loop`: a piece.
   - `command` empty, with a `reason` (an AI agent): the thing has no review loop. Read
     [hand-off](scope-handoff.md). When the ask also holds an app or an automation, keep the pieces and say the
     reason in one line instead of handing off.
   - `target: unknown`: read [what is this for](scope-unknown.md).
   - A `check` line: run the router again with the kind it names, or keep it when you are sure.
5. **Write each piece** into `R/scope.json`, beside `"frontDoor": "review-loop"`, as `p1`, `p2`, …, apps first:
   - **An app piece.** `loop`: the command; `name`: the app's name; `target`: `"app:<name or id>"` for an app this
     solution holds, `"url:<address>"` for a deployed web address it does not, `"bundle-id:<id>"` for a mobile app
     it does not; `way`: `page` with `--page`, `flows` with `--flows`, else `whole`; `flags`: the flags as typed,
     word for word (`--width`, `--pages`, `--flows`, `--page`, `--nitpicks`, `--no-tickets`, `--experience-only`,
     `--no-automations`); `dependsOn`: `[]`.
   - **An automation piece the ask names.** `loop`: `automation-review-loop`; `name`: the automation's name, or its
     id when the router found none; `target`: `"automation:<name or id>"` for one this solution holds (the router
     answered its `id`), else `"automation-id:<id>"` with the id from the link or the id in the ask; `way`: `whole`;
     `dependsOn`: `[]`.
6. **The automations each app calls.** For every app piece whose target is `app:…`, unless the person said
   `--no-automations` or `--experience-only`:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" automations "<the app's id>" --json`. For the whole solution,
   run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" automations --all --json` once instead. Each entry of its
   `automations` becomes one more piece: `loop`: `automation-review-loop`; `name`: its `name`, or its `id` when it has
   none (an automation the solution does not hold; the read step learns its name); `target`: its
   `target`, as printed; `way`: `whole`; `dependsOn`: `[]`; and `calledFrom`: `"<app name>: <its calledFrom, joined>"`
   (for the whole solution, its `calledFrom` alone, or `"the solution"`). An automation that two apps call, or that
   the ask also names, is one piece: join the `calledFrom` lines. Keep its `covered` and `notRead` lists in
   `R/scope.json` under `"automations"`, as printed.
7. **The calls.** Run `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --calls`: each `call` step
   with its `rule:`. Give each `{ "run": true|false, "why": "<reason from the flags and the target, applying its rule>" }`.
   Read no graph or how-to file.
8. **Check it.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"`. Fix every `problem scope:` line
   it prints, then run it again until there is none.
9. Say in one line what is reviewed and by which loop: `<app> by <its critic loop>, and <n> automations it calls by
   automation-review-loop: <their names>`. Add `Covered by a caller's review: <names>` and
   `Not read, so its automations may be missing: <names>` when those lists hold any. Then go on to the pieces in
   this turn.

## Done when

`node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` prints no problem and one line per piece, or
`halted` after a hand-off.

## If it fails

- `no app <x> in this solution's cache`: a deployed address or a bundle id the solution does not hold is still a
  review: write it as `url:` or `bundle-id:`, as [what is this for](scope-unknown.md) says.
- `<n> apps are named <name>`: name it by id.
- `no automation <x> in this solution's cache`: the solution does not hold it. Write its target as
  `automation-id:<id>`; with only a name and no id or link, ask for the link in one question.
- `automations` answers `no wiring`: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh --json`
  once, then ask again. Still none: go on with the app piece alone, and say `the app's automations could not be
  listed` in the line of step 9 and in the closing summary.
- `automations` answers no automation: the app calls none. Say so in the line of step 9; there is no automation
  piece.

## Know this

- Each critic asks its own questions in its brief step; an automation piece asks none. The front door asks only
  which app or automation, when it must.
- An app's automations are the ones its pages reach through a data source or an event, for a no-code app and a
  Code Builder app alike. Each review also reads every automation that one calls, so a callee is not a piece of its
  own. For the whole solution, an automation that only another one calls is `covered`.
- An automation piece only reads the tenant. Its read step is quick; its judging runs in the background while an
  app's critic walks the pages.
- `--experience-only` skips the config review, the code review and the automation reviews; `--no-automations` skips
  only the automation reviews; `--no-tickets` the tickets. Each is a call, or a piece left out, with that reason.
- When you had to ask what the ask was about, add
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.

## Do not

- Do not pick a loop's name yourself (the router names it), or write anything on the tenant.
- Do not start a critic for an AI agent: its review is its experiment scorecard.
- Do not leave an app's automations out because there are many: say how many, and review each.
- Do not skip a required step, or leave a `call` step without one; the steps command prints each.
