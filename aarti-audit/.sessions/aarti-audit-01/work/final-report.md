# Audit — Sales app, aarti-industries.uat.unifyapps.com (read-only, nothing changed)

App: interfaceId `sales` (AIL App Store / sales), type MOBILE, mode config, access PRIVATE.
Reviewed 4 Dec 2026, 08:15–09:05 UTC. Nothing was created, changed, published, deployed or deleted.
Read-only reads used: application-builder, automation-code, object (Storage), solution, agent-builder, plus two live
passes by headless-reviewer (ua-browser + platform browser). No form was submitted.

## What exists (read back this run)

| Kind | Name | Id | Note |
|---|---|---|---|
| app | sales | `sales` | MOBILE, PRIVATE, 29 pages + 3 modules, 211 data sources |
| object | scheduled_chats | `scheduled_chats` | 2 rows, both CANCELLED, owner 118420 |
| object | product_manager | `product_manager` | 189 rows |
| object | teams | `teams` | 30 rows |
| object | business_segment | `business_segment` | 5 rows |
| object | knowledge | `knowledge` | 410 rows |
| object | pinned_chats | `pinned_chats` | 776 rows |
| object | unread_message_count | `unread_message_count` | — |
| object | e_chat_queue | `e_chat_queue` | 5 cols |
| object | e_generic_chat_config | `e_generic_chat_config` | — |
| automation | Schedule Chat Runner | `6aeb3f051c0b6c07bffba017` | SCHEDULED every minute, deployed |
| automation | Schedule Chat Save | `6aeb3e8403a4380110afd4cf` | callable, deployed |
| automation | Link Scheduled Chat To Project | `6afe8ff892c0d1177e34c9e6` | callable, deployed |
| automation | Sales App \| Sync User Delete From App Store | `6b0fe1f92e46ef202c033916` | on_user_delete, deployed |
| automation | Sales App \| Sync User Update From App Store | `6b0fe1f6d405d842d9721666` | on_user_update, deployed |
| automation | Sales App \| Sync User From App Store | `6b0fdd4a7e83be583b0778df` | on_user_create, deployed |
| automation | Sales App \| Sync Users and Teams Reconcile (+Hourly) | `6b0fdd182d96403e19d615b7` / `6b0fdeb23e3f290caa33170a` | deployed |
| automation | Delete User | `691212a55cb9d4719ada5747` | callable, deployed |
| automation | Delete Users | `692eeef254a72d3cf64353c2` | callable, deployed — hard-coded domain list |
| automation | Remove User From Group | `6912178bdad21840f4133e3b` | callable, deployed |
| automation | Is Admin Team Member | `6b0130698d70e65485d271bf` | callable, fails closed |
| automation | ZZ One-off scheduled chat backfill | `6af3479de1daba6d6982ff26` | NOT deployed |

## The gaps

### A. User management and access control
1. **Admin page is not gated on the page.** Page `e_6a833d43fb1ee2771add7d08` has no permission map and no gate block; the only admin check (`Is Admin Team Member`, `6b0130698d70e65485d271bf`) is used by the drawer module `e_6a9ab0fea397f67f7066bc54` to hide the *link*. Any signed-in user who types `/p/0/interfaces/sales/preview/admin` gets the searchable list of all 189 users. Steps: sign in as a non-admin, open the Admin URL. Impact: full user list exposure. Fix: put the gate on the page (block/data-source permission) and set the app permission group, not only on the drawer.
2. **No app-level permission groups in use.** `get_permission_group_options` returns one group, `Group 1` (`6abddd907dc2253dfda4d439`); no page carries a `permissions` map, which means "everyone can access" by default. Impact: every page is reachable by any app user.
3. **Delete of a user leaves their data behind.** `Sales App | Sync User Delete From App Store` deletes only the `product_manager` row and strips the name from `teams.product_managers`. It never touches `scheduled_chats`, `pinned_chats`, `knowledge`, `e_chat_queue`, spaces or user groups (verified: 0 mentions of any of them in its code). Impact: orphaned schedules and chats that keep running under a deleted user id.
4. **Deactivation and deletion take different paths.** `Sync User Update From App Store` deletes the manager record when the user is deactivated or blocked, so a deactivated manager disappears but their schedules do not; a deleted user is handled by a different automation. Impact: inconsistent state depending on how the account was removed.
5. **`Delete Users` is a bulk destructive automation driven by a hard-coded email-domain list.** `692eeef254a72d3cf64353c2` loops up to 1200 pages × 100 users and deletes every user whose email contains any of ~34 fragments (`t-systems.com`, `ote.gr`, `.gr`, `.de`, `.com`, `.net`, `.pl`, `.cz`, …). It is deployed. Steps: call it. Impact: a stray call deletes a large part of the tenant's users. Fix: remove it or gate it hard.
6. **Duplicate and junk manager records.** `product_manager` holds 189 rows for 189 distinct `userid`, but names repeat: `priyansh` ×3, `shivani` ×2, `test` ×4, 3 rows with a blank name, 2 rows sharing `shivani@gmail.com`, and 1 row with no `userid`. Impact: duplicate cards in Admin, wrong manager resolution.
7. **Teams data is largely empty.** 30 `teams` rows: 25 have no `product_managers`, all 30 have no `business_segment`. Impact: Admin → Teams and the Filters show near-empty rows.
8. **Update Password never asks for the current password.** Page `sales_update_password` has only `New password*` and `Confirm new password*` plus Submit. Steps: open `/update-password`. Impact: a hijacked session can change the password without knowing the old one. Fix: add a current-password check server-side.
9. **The app's own login page is unreachable from a deep link.** `/preview/login` collides with the platform `/login`; a plain navigate to `/login`, `/resetpassword`, `/update-password` (and any other page) goes to the platform login with `returnTo`. Impact: the app's auth pages cannot be reached or tested directly.
10. **The Admin user list shows test accounts.** 189 users including `derrfrf`, `dmisnfg`, `testUser1..3`, `test433rt`, `Sales IQ Empty Scheduler 2/3`, `Aafrin Shaikh Test`. Impact: on a tenant with real data this is the first thing to clean.

### B. Automations, schedules and orphaned processes
11. **Schedules keep running for deleted or deactivated users.** `Schedule Chat Runner` (`6aeb3f051c0b6c07bffba017`, cron `* * * * *`) fetches every `scheduled_chats` row with `status = ACTIVE` and `nextRunAt <= now` and nothing else — it never checks that the owning `userId` still exists, is active, or is not blocked (its code has no user lookup and no `active`/`deleted` test). It then invokes the agent, creates a new chat owned by that user id, and shares the record into the space. Steps: schedule a chat, delete the user. Impact: agent runs and billed model calls continue forever for a removed person. Fix: join the schedule to the user and cancel/skip when the user is gone.
12. **The Runner writes on behalf of a user who may no longer have access.** It calls `standard_entities_update_space` and `share_records` with no permission re-check.
13. **`Schedule Chat Save` trusts the user id the app sends.** Its inputs take `userId` and `userEmail` straight from the page (`userContext['id']`), with no server-side check that the caller is that user. Impact: a crafted call can create or edit a schedule for another user. (Config-read; not exercised.)
14. **Leftover and deprecated automations still deployed.** `[Deprecated] GPC Run Scheduler` (`6b04a44d8083cc3fd06ffa01`), `[Deprecated] GPC Daily Scheduler` (`6b04ac89158e1608a3c70d57`), `GPC POC Generate Scheduled Tasks (daily)` (`6b04e0ba63f4302c9d1fa437`, daily 06:00 IST), `GPC A23 Scheduler Tick`, `GPC A24 Scheduler Admin`, `Cancel Old Versioned Indexer Schedulers`, `User Query Cache Eviction Schedule`, plus 63 "schedule" workflows on this tenant. Impact: unknown background work on a Sales app tenant.
15. **`ZZ One-off scheduled chat backfill` is undeployed but still present.** Impact: dead code, and a backfill that would re-run if anyone deployed it.
16. **The hourly reconcile cannot fix a missed delete.** `Sync Users and Teams Reconcile` creates and updates `product_manager`/`teams` only; it has no delete path, so a user the delete event missed stays forever.
17. **No automation cleans a deleted user's chats, pins, knowledge or queue rows.** Searching the tenant for cleanup/orphan/purge automations returns nothing that covers the Sales objects.

### C. Application functionality and UI
18. **The link you gave opens the builder console, not the app.** `https://aarti-industries.uat.unifyapps.com/p/0/interfaces/sales/` redirects to `/overview` (the interface console with tabs Overview–Tests–Versions–Releases and a phone mock-up). Only `/p/0/interfaces/sales/preview/<slug>` renders the app. Impact: a shared link never reaches the running app.
19. **First load logs a real failure.** A 500 on `/api/workflow/execute/node?name=fetchCase` and `UAFetchError: Workflow execution failed` on `/preview/all-copilot-chats`; also `WebSocket wss://…/mqtt failed: net::ERR_NETWORK_ACCESS_DENIED`. Impact: noisy failures that hide real ones.
20. **`/edit-business-segment` never finishes loading — blocker.** Opening Edit Business Segment with no record selected paints "Edit segment" over ~20 grey skeleton rows with a greyed-out Save and never resolves; there is no message and no way out but the back arrow. Steps: open `/preview/edit-business-segment`. Impact: dead end for the user.
21. **`/admin-dup` is a live placeholder page.** Page `e_6ab004d67c81503dbc12af5d`, 4 blocks: one Tabs block whose items still read `Tab 1`, `Tab 2`, `Tab 3`, all bodies empty. It sits at a real address. Impact: shipped placeholder.
22. **`/not-access-card` prints the literal word "undefined" three times.** Bindings `You need access to this {{ pageInputs['entityLabel'] }}`, `Sorry, you can't access this …` and `Back to {{ … }}s` have no fallback; reached without the input, the page renders "undefined". Impact: an access-denied screen that looks broken.
23. **`/businessdetails` (Segment details) cannot resolve from a deep link.** It shows "Couldn't load this segment. Go back and try again." because the slug carries no id and there is no pick-a-segment fallback; three console errors.
24. **An unknown slug renders a blank page, not a 404.** `/preview/this-page-does-not-exist` shows only an empty Notifications region.
25. **Seven pages resolve at no address.** `get_page_paths` reports `page-without-slug` for `e_6a9687c57bf9455c531e978f`, `e_6a968903a397f67f7052487b`, `e_6a968e14a397f67f70525fab`, `e_6a9698b97bf9455c531ef358`, `e_6a96ae17a397f67f70534aba`, `e_6a96c3f57bf9455c53202c89`, `e_6a96fb37a397f67f70549fea`. Impact: dead pages reachable only in the builder.
26. **AddKnowledge shows the same failed document twice and blocks adding.** Two consecutive identical rows, `failed-execution-recovery.html`, both badged Failed, both HTML · Oct 26 2026; the "Add content" button is disabled in that state. Impact: duplicate knowledge rows and no recovery path.
27. **Admin → "Filter users" leaves the page.** It navigates to `/preview/filterproductmanager` (header "FilterProductManager", title "Filter users"), a full-page filter with Users/Teams/Business segments/Local groups/Export groups tabs. Impact: the filter is not in-place and lands on the product-manager page.
28. **`/project` shows an empty list with no empty state.** The body is blank — no rows, no empty-state text, no loader — and the "New project" control was not painted in any shot. Impact: a first-time user sees a blank screen.
29. **Drawer and header controls are unusable in places.** The hamburger on `/all-copilot-chats` has no accessible name; the header/back control on Scheduled chats and the hamburger both timed out ("element did not become ready — covered, moving, or re-drawn under the pointer"); the drawer's `Chats` and `Projects` items could not be reached.
30. **`/update-password` title is truncated** to "Update passw…" and the page's Form declares a `header` slot it does not have.
31. **`/drive-connected` text is cut mid-sentence:** "Not opening? Switch back to the Aarti IQ app — it will pick " — with no continuation. It is also a **public** page (`publicAccess: true`).

### D. Data management
32. **`scheduled_chats` has no unique key and no primary key** (`uniqueKeyFields: []`, `primaryKey: null`), so duplicate schedules for the same user/prompt cannot be prevented at the object level. Only 2 rows exist and both are CANCELLED.
33. **776 `pinned_chats` rows, and the sampled ones all have `isPinned: false`.** Rows for a pin that is not pinned, with ids like `enterprise_search_agent_undefined_115979` (the literal string `undefined` inside a record id).
34. **No retention or cleanup for chat, pin, knowledge or schedule data.** No cleanup automation exists for these objects; `knowledge` is at 410 rows with at least one duplicate failed document.
35. **Duplicate manager rows** (see gap 6) and **empty teams fields** (see gap 7).
36. **The `Delete Users` automation deletes users by email-domain substring**, a data-integrity risk on its own (see gap 5).

### E. Security and permissions
37. **Critical: direct injection of `userContext` into data sources.** The app's own best-practice report fails `CHECK_7` (critical, security) on: Scheduled chats ×4 (`fetchScheduledChats`, `scheduleChatResume`, `scheduleChatCancel`, `scheduleChatPause`), Admin ×1 (`isAdminTeamMemberGate`), Chat History ×12+ (`rescheduleForResume`, `pauseScheduledChat`, `resumeScheduledChat`, `scheduledCaseIds`, `fetchScheduledChats1`, `renameScheduledChat`, `cancelScheduledChat`, `FetchSharedHistory`, `UnPinnedChats`, `PinnedChats`, `fetchRecordsSpace`), Projects ×1, Project Details ×10, Project Chat ×4, All Copilot Chats ×4.
38. **Critical: data sources triggered before navigating** (`CHECK_49`) on Projects, Project Details and Project Chat.
39. **Critical: unnecessary data source calls** (`CHECK_2`) on Projects and AddKnowledge.
40. **Critical: long action delays** (`CHECK_50`) on Projects, Project Details and Project Chat.
41. **No failure action on the admin gate** (`CHECK_38`, medium) — `isAdminTeamMemberGate` has no `onFailure`, so a failing gate leaves the UI in an undefined state.
42. **No SSO — username/password authentication** (app-level `CHECK_97`, medium security). The app's own report flags it.
43. **Default brand assets** (app-level `CHECK_31`, low) — the app still uses default logos.
44. **No roles or permissions shown in the Admin user list**, and no way to see or change a user's role from the app.

### F. Edge cases, states and quality (from the app's own best-practice report)
45. **Missing loading states** (`CHECK_9`, medium): Projects ×3, Project Details ×4, All Copilot Chats ×1, AddKnowledge ×1.
46. **Slow data loading** (`CHECK_1`, medium) on Scheduled chats, Admin ×3, Projects ×2, Project Details ×3, Project Chat ×3, All Copilot Chats ×2, AddKnowledge ×4.
47. **Empty on-click interactions** (`CHECK_76`, medium): Project Details ×1, AddKnowledge ×10 — buttons that do nothing.
48. **Page scores:** Chat History **53**, Project Details **59**, Projects **67**, Project Chat **67**, AddKnowledge **78**, All Copilot Chats **80**, Scheduled chats **87**, Admin **87**. Chat History carries 123 failing checks, Project Details 54, AddKnowledge 45.
49. **Long inline bindings** (over 200 chars, up to 694) on Chat History (`b_Ja0hi`, `b_SSIiq`, `b_gqePJ`), Project Chat (`b_nRPeH`, `b_LsSXz`), Project Details (`b_V0PUV`, `b_YydeI`, `b_CVlms`). Impact: fragile pages, hard to maintain.
50. **Hardcoded hex colours in custom CSS** (low): Admin ×4, Projects ×20, Project Details ×27, Project Chat ×17, All Copilot Chats ×26, AddKnowledge ×25, Scheduled chats.
51. **Cosmetic:** Canvas2D `willReadFrequently` warning on Scheduled chats; nested Repeatables (Projects); child height in percentage (Project Chat).

## Not verified
- Any page the two live passes could not render: Chat History, Project Chat, Projects (list half), Project Details, UserProfile, Drive Connected, admin-dup, Not Access Card, and the Add/Edit forms (AddManager, EditManager, Add Team, Edit Team, Add Business Segment) — `ua-browser` returned a blank phone frame for these and the platform browser lost the saved sign-in partway.
- The Admin **Teams** and **Segments** tabs were not opened.
- No login was attempted with any credential, so "can the app be entered without a valid account" is unanswered.
- No destructive scenario was executed: no user was deleted, no schedule left to run, no form submitted. The orphaned-schedule finding is proved from the automation's own code and the object's own fields, not from a live delete.
