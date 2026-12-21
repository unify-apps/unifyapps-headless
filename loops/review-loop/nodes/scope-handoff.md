# scope: hand-off

Read when the router names no review loop and the ask holds nothing else: an AI agent. The front door reviews no
piece of it. An automation is not handed off: it is a piece of `automation-review-loop`, as [scope](scope.md) says.

| The router answered | The run goes to | `loop` in the hand-off |
| --- | --- | --- |
| no `command`, with a `reason`: an AI agent (its experiment scorecard, `/ua:test-loop run <agent>`) | chat | `chat` |

1. **Write `R/handoff.json`:** `{ "loop": "<loop>", "why": "<the router's answer, in one line>" }`.
2. **Say it** in one line: the router's `reason`, which names where that thing's review is. Start no loop for it.
3. **Close the front door.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` now prints
   `halted`: do finish by its how-to. Nothing was made, so finish passes the gate, writes a one-line summary and
   runs the self-review.
