### 2026-11-30 · zz-headless-automation-builder · resolved
Bug: A storage create step written with the object's display name in `object_type` compiles to the error `storage.unknownObjectType`, even though the plan handover said the object `name` would work ("Use that id (or the object name) in the create step").
Context: Operation `compile_and_save_workflow` on a callable automation creating a record in object `zz_af_chat_ticket`. Input `object_type: "zz_af_chat_ticket"` (the object's name); the tenant slug is `obj_wdeis`.
Where: mcp-tool
Evidence: compile_and_save_workflow answered `{"severity":"error","rule":"storage.unknownObjectType","message":"there is no Storage object \`zz_af_chat_ticket\` on this tenant. The run fails with \"ENTITY_TYPE with id zz_af_chat_ticket not found\". Use \`describe_storage_object\` to find the right slug, or tell the user the object the brief names does not exist yet."}`. Replacing the value with `obj_wdeis` compiled and saved (version 0).
Cause: Confirmed: `object_type` accepts only the entity-type id (the `obj_…` slug), not the object's name; the plan handover text that offered the name as an alternative is wrong.
Regression: Write a storage create step with `object_type` set to an object's display name and compile; it must fail with a message that names the `obj_…` id to use, and pass with the id.
