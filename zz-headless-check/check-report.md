# Headless health check — ai-factory.engineering.unifyapps.com

Plugin copy version: 0.0.12 · Run: 2026-12-03 ~20:12 (Asia/Dubai) · Read-only, nothing written to the tenant.

| Part | Check | Result | Next step |
| --- | --- | --- | --- |
| Page browser | page sign-in | fails — ua-browser landed on https://platform.engineering.unifyapps.com/login?returnTo=%2F, a sign-in page | the person signs in to platform.engineering.unifyapps.com again in AI Factory Agent Secrets; until then every page check and screenshot shows the sign-in wall |
| Not checked here | privacy check and local hooks | not here — laptop only, no hooks run in AI Factory | — |
| Not checked here | plugin updates | not here — the copy is the repository's, no update path here | — |
| Not checked here | Figma | not here — members have no Figma tools | — |
| Not checked here | Atlas | not here — members have no Atlas tools | — |
| Not checked here | Chrome | not here — not available on these sandboxes | — |
| Not checked here | Gmail and Drive | not here — members have no such tools | — |
| Tenant | sign-in | works — login answered host ai-factory.engineering.unifyapps.com, saved tenant matches; storage-check reports storage platform, no missing objects, signInRegistered true | — |
| Plugin | plugin copy | works — $R/.claude-plugin/plugin.json version 0.0.12 | — |
| Tool server | application-builder | works — get_role_options returned roles: [] | — |
| Tool server | object | works — list_env_variables returned 1 variable | — |
| Tool server | automation-code | works — list_connections returned 1 connection (total 1) | — |
| Tool server | agent-builder | works — list_agents returned ok, 0 agents | — |
| Tool server | app-testing | works — list_test_users returned AFE Local Test, 5 hits | — |
| Tool server | connection | works — list_connections returned 1 connection | — |
| Tool server | solution | works — search_solutions returned 8 matches | — |
| Tool server | evaluation | works — get_metric_library returned ok, 0 templates | — |
| Tool server | api-gateway | works — list_api_groups returned Voice group, total 7 | — |
| Tool server | connectors-sdk | works — list_custom_connectors returned ok, total 0 | — |
| Tool server | changeset | works — list_changesets returned 1 of 106 outbound changesets | — |
| Tool server | code-builder | works — list_code_skills returned 25,844 bytes of valid JSON, read to its end | — |
| Tool server | context-graph | works — list_context_graphs returned 1 of 3 graphs (Agent memory, LIVE) | — |
| Member | zz-headless-object-builder | works — named ua-safety and a rule from it, made no Bash call | — |
| Member | zz-headless-automation-builder | works — named ua-safety and a rule from it, made no Bash call | — |
| Member | zz-headless-app-builder | works — named app-craft and a rule from it; echo ok ran; ua-browser check passed | — |
| Member | zz-headless-agent-builder | works — named agent-builder skill and its read-before-write rule, made no Bash call | — |
| Member | zz-headless-graph-builder | works — named ua-safety and a rule from it, made no Bash call | — |
| Member | zz-headless-code-app-builder | works — named ua-safety and a rule from it, made no tenant call | — |
| Member | zz-headless-reviewer | works — named ua-safety and a rule from it, made no Bash call | — |
| Member | zz-headless-tester | works — named ua-safety and a rule from it, made no Bash call | — |
| Page browser | page browser | works — ua-browser printed its JSON (HTTP 200, exit 0) and /sandbox/workspace/zz-headless-check/check-browser.png exists (91,728 bytes) | — |
| Lead | delete gate | works — DeleteOnTenant is in the tool list, so deletes wait for the person's approval card (not called) | — |
