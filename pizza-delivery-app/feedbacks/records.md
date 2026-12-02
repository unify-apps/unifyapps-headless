### 2026-12-02 · 0135e7-app-agent-1 · unresolved

Bug: The App look line reaches a builder with one token replaced by a placeholder, so it cannot be stored exactly as the message reads it.

Context: app task t5 of plan e_6b0fda8bf778261c390135e7, storing the app look as the app theme with skills/app-craft/scripts/app-look-args.mjs.

Where: UnifyApps Headless

Evidence: The batch message and the plan file both show the line as "· [agent secret] because a walk-in orders from a phone in a bright room ·", where the spec file specs/orbit-pizza-delivery-a-pizza-delivery-app-on-e_6b0fda8b466277122d96bf43.md holds the real colour-scheme word in the same place. Writing the message text verbatim to look.txt and running "node app-look-args.mjs theme --look-file look.txt --app-id orbit-pizza-delivery --out-dir ." then either refuses the line or stores a placeholder colour scheme; scripts/lib/app-look.mjs matches /\b(light|dark)\s+because\s+\S/u.

Cause: Suspected: a redaction pass applied to the plan file and to the message a builder receives, but not to the spec file. Next check: diff the same line in the batch file and the spec file on a fresh task.

Regression: write the batch file line verbatim to look.txt and run the app-look-args.mjs theme command; it fails or stores a placeholder scheme, while the same line copied from the spec file succeeds.

### 2026-12-02 · 0135e7-fde-agent-1 · unresolved

Bug: The `sort` argument of `get_records` has no documented shape, so the first call is always a guess.

Context: object task t3 of plan e_6b0fda8bf778261c390135e7, proving the Pizza Order list read sorts by `placedAt` newest first. The skill documents the `filters` grammar in full but says nothing about `sort`.

Where: UnifyApps Headless

Evidence: `node scripts/tool-calls.mjs object get_records '{"host":"https://orbit.uat.unifyapps.com","objectId":"OBJ_pizza_order","sort":[{"field":"placedAt","direction":"desc"}],"limit":1}'` answers `MCP error -32602: Input validation error: Invalid arguments for tool get_records: Invalid input: expected object, received array at sort`. The same call with `"sort":{"field":"placedAt","direction":"desc"}` succeeds and echoes `"sorts":[{"field":"properties_placedAt","order":"DESC"}]`, so the accepted shape is one object (not a list) with keys `field` and `direction`.

Cause: Confirmed: skills/object-storage-manager/SKILL.md documents the `filters` grammar and every other `get_records` argument but gives `sort` no shape at all.

Regression: run the two commands above against any object; the array form fails and the single-object form succeeds. Documenting the shape makes the first call correct.

### 2026-12-02 · 0135e7-fde-agent-2 · unresolved

Bug: A record task was dispatched with a body its own target object's live schema refuses, because a sibling plan running in the same session had already changed that object.

Context: record task t4 of plan e_6b0fda8bf778261c390135e7 (session pizza-orbit-1), seeding six Pizza Menu Item rows with category values Classic/Veg/Premium. The same session's sibling plan e_6b0fdc57466277122d96ce21 (session orbit-pizza-delivery-app-u1) had updated OBJ_pizza_menu_item at 08:54:31Z to codes classic/veggie/meat/specialty and seeded eight rows at 08:56:11Z, before t4's batch file was written at 08:56.

Where: UnifyApps Headless

Evidence: t4's batch file states "records 0 before this task" and "category (string single-select with the options Classic, Veg, Premium)", while a live get_objects on OBJ_pizza_menu_item (v2) returns oneOf classic/veggie/meat/specialty and a live get_records returns total 8. apply_record_edits with the body's six rows answers: "edits.0.properties.category: 'category' only allows: classic, veggie, meat, specialty; got Classic".

Cause: Suspected: two in-progress plans of one solution are dispatched to builders without re-reading the target entity's live state, so a batch's "Built so far" facts can be stale. Next check: compare every running task's batch file snapshot against a live read of its entity in the sibling plan's session.

Regression: run entity context object OBJ_pizza_menu_item and a batch file written after a sibling plan's schema update; the batch's "Built so far" no longer matches the live object, and the task's write is refused.

### 2026-12-02 · 0135e7-app-agent-2 · unresolved

Bug: A page-layout task of one plan was dispatched onto a page a sibling plan of the same solution had already rebuilt, so its only write was refused and its whole batch was stale.

Context: page-layout task t6 of plan e_6b0fda8bf778261c390135e7 (session pizza-orbit-1), laying out the Menu page e_6b0fdb04dfeb7c2b38ec3af1 of app orbit-pizza-delivery, whose batch file states the page holds three empty blocks.

Where: UnifyApps Headless

Evidence: the batch file was written 08:56Z; the sibling plan e_6b0fdc57466277122d96ce21 (session orbit-pizza-delivery-app-u1, created 08:52:39Z) ran its own "Lay out the Menu page" t9 on the same page id, and a live get_page_outlines at 09:16Z read back version 8 with 27 blocks and a page data source menuItems. apply_page_edits with expectedVersions {page: 0} answered VERSION_CHANGED expected 0, found 5, nothing written.

Cause: Suspected: a successor plan forked under the same spec and solution does not interrupt or hold the predecessor's ready tasks, and plan ready dispatches both plans' builders onto the same page ids. Next check: compare the tenant solution record's planId against the planId of every in-progress plan of that solution before grouping its ready work.

Regression: run plan ready for both plans of one solution and read the tenant solution record; the predecessor still groups a page-layout for a page id the successor is already building.
