### 2026-12-02 · 96ce21-fde-agent-1 · unresolved

Bug: apply_object_batch ends with a top-level `FAILED:` note about metadata the batch never sent, while every step wrote and the object is correct.
Context: object task t2, plan e_6b0fdc57466277122d96ce21; one batch step ran add_fields with four new fields on the existing object OBJ_pizza_order beside a rename, a picklist update and set_required; the result answered `wrote: true` with all three steps `ok`.
Where: mcp-tool
Evidence: result note `FAILED: the platform answered 200, but these changes are not in the object it stores now: OBJ_pizza_order.metadata.filterableFields`, and that object's `notStored.metadata.filterableFields.sent` names only the 9 pre-existing fields while the live `get_objects` read-back shows filterableFields covering all 13 fields. The four sent in the same call are the ones "missing" from the stale comparison list.
Cause: Suspected: the tool derives `metadata.filterableFields` from the object before the same call's `add_fields` runs, then compares that stale list with what the platform stored after the add.
Regression: run a one-step apply_object_batch whose step add_fields four fields on an existing object, then read the result note: it reports FAILED for `metadata.filterableFields` although the stored list is right.
