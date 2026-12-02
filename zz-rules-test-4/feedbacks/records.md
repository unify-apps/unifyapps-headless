### 2026-12-02 · f05be6-app-agent-2 · resolved

Bug: The config self-check gate cannot run right after `create_pages`, because `create_pages` writes the interface record and `rule-check.mjs` then refuses the app as uncached.

Context: page-layout task t2, after `create_pages` created the page `e_6b10367d6169ec117468ee43` and `apply_page_edits` wrote the blocks. Command run from the solution folder exactly as `app-verify` § The config self-check writes it: `bash "${CLAUDE_PLUGIN_ROOT}/scripts/run-node.sh" "${CLAUDE_PLUGIN_ROOT}/skills/app-best-practices/scripts/rule-check.mjs" --app-id zz-rules-test-4 --pages e_6b10367d6169ec117468ee43 --session zz-rules-test-4 --out .sessions/zz-rules-test-4/gate/hello-after.json --touched b_TjhWN,b_Vd9Yo,root_id`.

Where: UnifyApps Headless

Evidence: exit 2 with `The app zz-rules-test-4 is not cached (stale: interface-edit). Run \`solution refresh --json\` and run again.` The same command exited 0 with `findings: []`, `errors: []` after `ua.mjs solution refresh --json`. `ua.mjs entity context page ... --save` answered `{"cache":{"status":"miss","reason":"page-not-cached"}}` for the same reason and told the reader to run `solution refresh`.

Cause: Confirmed: `create_pages` updates the interface record, which marks the app's cache entry stale, and the gate reads the cache without refreshing it first; the skill's own steps do not name the refresh between the page write and the gate.

Regression: A page created by `create_pages` in a fresh session, then the gate command run with no other step between — it exits 2 before the refresh and 0 after.
