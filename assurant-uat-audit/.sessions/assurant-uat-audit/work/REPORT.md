# Assurant RBAC | Documents (app-c8c2b6752bc4) — platform dependency & health report

Tenant: assurant-uat.uat.unifyapps.com · Read-only sweep · 2 Dec 2026

## 1. What the application is

| Item | Value |
|---|---|
| Name | Assurant RBAC \| Documents |
| Interface id | app-c8c2b6752bc4 |
| Type | WEB, PRIVATE, desktop |
| Kind | **code app** (Code Builder, mode `code`) — React app kept in Code Builder's git, not platform pages |
| Interface record version | 50 |
| Published | yes — v45, commit `7ebc3ea4be051d15fbc09c3cdeee6e829c9b9173` (2 Dec 2026 11:16Z) |
| Git linked | **no** — "Not linked to a git repository: work only on main" |
| Solutions holding it | Astra usecase `e_6b0d6dd3466277122d63ca38`; Assurant ABAC Access Control `e_6b09e48fdfeb7c2b3838fa60` |
| Sign-in | one app-scoped PASSWORD provider "Login" `6b0abf41923d4762554f45c9` |
| Tests | no Test Studio suites on the app (0) |

It is the Knowledge-Manager / PEC-expert / employee front end for Assurant's document
library and HR case triage. Roles seen on screen: Knowledge Manager > PEC expert >
Employee; "HR Assistant" is the in-app assistant name.

Because it is a code app, the platform holds **one global placeholder page**
(`e_global_app-c8c2b6752bc4`, 3 blocks) and **41 data sources**; every real screen is a
React route in the app's own repository. The app is in `legacyFlatMode` (no page-path
tree) and its navigation `defaultPageId` is the string `/pec`.

## 2. How it is put together

The 41 data sources are all the same shape: `callables` / `callables_call_automation`
with a hard-coded `automationId`. So every screen action is a call into a tenant
automation, and the automations hold all identity, role checks and data access. There
are no object data sources, no connectors and no API-gateway groups in the app itself.

41 callables the app calls, by name (id): Raise Knowledge Issue, Raise Knowledge Gap,
List Similar Resolved Cases, Ask About Case, List Employee Earlier Cases, Suggest Case
Answer, List Knowledge Issues, Update Knowledge Issue, Set Document Category, List
Admin Documents, Prefill Intake Answers, Save Case Team, List Case Teams, Post Case
Message With Files, Update Case, List PEC Cases, Get Live Intake Questions, List My
Direct Reports, Post Case Message, Get Case, List My Cases, Raise Case, Ask ERIN, Get My
Role, Delete Intake Question, Discard Intake Changes, Publish Intake Questions, Reorder
Intake Questions, Save Intake Question, List Intake Questions, Get Document, Delete User
Group, Save User Group, Get Catalogue, Save Catalogue Value, List User Groups, Delete
Document, Save Document, Get Document Preview, List My Documents, Ensure My Access.

## 3. Custom dependency inventory

### 3.1 Automations (63 found by name; 60 mapped in the dependency sweep)

**RBAC engine (the core)**
- `Assurant RBAC | Assert Admin` 6b0ab64de70017387a98830f — gate for every admin call.
  Passes only when the session's own team list contains the **Knowledge Managers** team
  `6b0d9cced9cc1076e6f8fd12`. Fails closed with `RBAC_NOT_ADMIN`.
- `Assurant RBAC | Get User Attributes` 6b09e72a7eb7be14932f30ad — **a mock**: a map of
  24 test users with 8 Workday attributes, plus every email in `RBAC_ADMIN_EMAILS`
  answering as `us.worker`. Meant to be replaced by a real Workday call.
- `Assurant RBAC | Normalize Attributes` 6b09e7e4529db658ae9b7064 — normalises a user or
  a rule against the **Field Catalogue** (8 attributes).
- `Assurant RBAC | Match Rules` 6b09e72a71721a18bf03101b — pure matcher: AND across
  attributes inside one rule, OR across a group's rules; public groups match all.
- `Assurant RBAC | Resolve Conditions` 6b0ab64ea37eb04e2687fb8b — turns conditions into
  Access Group ids.
- `Assurant RBAC | Resolve Document Group` 6b09ea65a37eb04e26647d31 — idempotent
  get-or-create of an Access Group by groupKey.
- `Assurant RBAC | Compute User Access` 6b09eacd529db658ae9bbccb (63 nodes) — at login:
  attributes → normalise → match every Access Group → upsert the **User Access** row,
  then re-read groups created since and add them (closes the race with Backfill).
- `Assurant RBAC | New Group Backfill` 6b09eb05529db658ae9bc1f9 — on Access Group
  create: pages User Access 200 at a time and adds the new group to matching users.
- `Assurant RBAC | Nightly Reconcile` 6b09eb47529db658ae9bc762 — daily 02:00 UTC
  re-computation. **Saved, deliberately not deployed.**
- `Assurant RBAC | Ensure My Access` 6b0abba40c6c6c1ca0f7a463 — the login-time entry
  point that calls Compute User Access.

**Documents (Knowledge Manager)**
Save Document `6b0abb8ca37eb04e26889956` (26 nodes), Delete Document
`6b0abb44e70017387a98f203`, Get Document `6b0d38f6be8a322db747ac6c`, Get Document
Preview `6b0abc0c7eb7be149348df60`, List My Documents `6b0abbe5e70017387a98fe1a`
(30 nodes), List Admin Documents `6b0eaf45d635070c83b0d07c`, Set Document Category
`6b0eaf468aca6776f9ddbc2a`.

**Audience configuration**
Get Catalogue `6b0aba3b7eb7be149348be73`, Save Catalogue Value
`6b0aba88fd688001f383611e`, List User Groups `6b0abaac7eb7be149348c70f`, Save User
Group `6b0abb027eb7be149348ca75` (39 nodes), Delete User Group
`6b0abb2e71721a18bf1b2f26`.

**Intake questions** List / Save / Reorder / Delete / Publish / Discard —
`6b0d7375cc51037ef4ead3ab`, `6b0d73794ed50472960d4642`, `6b0d7381cc51037ef4ead793`,
`6b0d7381458f40575eb8fb74`, `6b0d73821df1be43d0e1127c`, `6b0d7382e649d20c92c84aed`.

**Knowledge issues** List Knowledge Issues `6b0fd708d405d842d97113e3`, Update Knowledge
Issue `6b0fd75fd635070c8308fd85`.

**Indexing / sync** Sync Document Knowledge `6b0d7efa1df1be43d0e29484`, Retry Document
Sync `6b0fdcf02d96403e19d61226`, Sharing Sync `6b0fbd8f8aca6776f924a080`.

**Retrieval** Search Documents `6b0e75dd7e83be583bae682a` (49 nodes), Knowledge Chunk
Filter `6b0d7ec5a58a576b8dd9c167` (30 nodes), Spike Chunk Filter
`6b0d53e3b9bd974fae879487`, plus the two "*Test Copy" variants
`6b0e75de2d96403e199b7d51` and `6b0d80377020df4e2fac03b9` — all three extra handlers
implement the same post-retrieval interface.

**Astra (case management)** Get My Role `6b0d7d267020df4e2fabbd6e`, Get Live Intake
Questions `6b0d7d2c4ed50472960ee371`, Ask Astra `6b0d7d5bf3ecf84ca0bad229`, Raise Case
`6b0d7d5bf3ecf84ca0bad233`, List My Cases `6b0d7d5c4ed50472960ef0c4`, Get Case
`6b0d7d5c4a6f1c3f7b374fdc`, Post Case Message `6b0d7d5d1df1be43d0e26a5a`, Post Case
Message With Files `6b0db66d4a6f1c3f7b3f1907`, List My Direct Reports
`6b0d7d5df3ecf84ca0bad26a`, List PEC Cases `6b0d7d5e7020df4e2fabc311`, Update Case
`6b0d7d5e7020df4e2fabc316`, Get My Case Teams `6b0e6b16d635070c83a2c774`, List Case
Teams `6b0e6b198aca6776f9cf81b5`, Save Case Team `6b0e6b1c70af0021a7272147`, Prefill
Intake Answers `6b0e7722acd2e9181d70586b`, List Employee Earlier Cases
`6b0fd8208aca6776f9280143`, Suggest Case Answer `6b0fd936acd2e9181dd30f50`, Ask About
Case `6b0fd937d635070c8309329c`, Raise Knowledge Gap `6b0fe1628aca6776f929851d`, List
Similar Resolved Cases `6b0fe1c43e3f290caa3363a5`.

**Shared platform automation it calls**
`Fetch Relevant Knowledge Chunks` 6784e8da2bf24b00b3975b17 — the actual vector search
(`aiAgentId`, `userQuery`, `knowledgeIds`, `limit`, `isSemanticSearchQuery`).

**Delete-me leftovers still deployed**
`Assurant ERIN | TEST similar cases (delete me)` 6b0fe1cdacd2e9181dd44d0d,
`Assurant ERIN | Get Live Intake Questions TEST COPY (delete me)` 6b0feb902d96403e19d8988c.

### 3.2 Storage objects — 12

| Object | id | Fields | Rows |
|---|---|---|---|
| Assurant RBAC \| Document | OBJ_rbac_document | 18 | 26 |
| Assurant RBAC \| User Access | OBJ_rbac_user_access | 7 | 29 |
| Assurant RBAC \| Access Group | OBJ_rbac_access_group | 5 | 26 |
| Assurant RBAC \| User Group | OBJ_rbac_user_group | 8 | 16 |
| Assurant RBAC \| Field Catalogue | OBJ_rbac_field_catalogue | 7 | 8 |
| Assurant RBAC \| Intake Category | OBJ_rbac_intake_category | 6 | 7 |
| Assurant RBAC \| Intake Question | OBJ_rbac_intake_question | 17 | 24 |
| Assurant RBAC \| Knowledge Issue | OBJ_rbac_knowledge_issue | 19 | 7 |
| Assurant Astra \| Case | OBJ_erin_case | 24 | 16 |
| Assurant Astra \| Case Team | OBJ_erin_case_team | 6 | 7 |
| Assurant Astra \| Case Message | OBJ_erin_case_message | 8 | (messages) |
| Assurant Astra \| Reporting Line | OBJ_erin_reporting_line | 5 | 6 |

Field highlights: Document carries `file`, `userGroupIds`, `customConditions`,
`customAccessGroupIds`, `accessGroupIds`, `status`, `knowledgeId`,
`indexedFileSource`, `knowledgeSyncStatus`, `knowledgeSyncError`, `category`,
`knowledgeRetryCount`. User Access carries `email` (lowercased, unique),
`attributes`, `groupIds`, `status`, `computedAt`, `lastSource`. Field Catalogue has 8
attributes (Company, Country, Grade, MCOM_Leader, PeopleManager, EmployeeType,
DeptCostCenter, CF_TF_Union_Worker). 26 Access Groups were produced by the matcher.

### 3.3 Environment variables — 4 (all non-sensitive, non-system)

| Name | Value | Read by |
|---|---|---|
| RBAC_RETRIEVER_AGENT_ID | e_6b0e752bf778261c39deef7c | Sync Document Knowledge, Search Documents, Sharing Sync |
| RBAC_KNOWLEDGE_SET_ID | e_6b0d7dfef778261c39ca2c79 | Sync Document Knowledge |
| RBAC_KNOWLEDGE_OWNER_USER_ID | 109033 | Sharing Sync, Retry path (runInUserContext) |
| RBAC_ADMIN_EMAILS | ab@unifyapps.com | Get User Attributes, List/Update Knowledge Issue |

### 3.4 AI agents — 3

- `Assurant RBAC | Document Retriever` e_6b0e752bf778261c39deef7c — retrieval holder,
  **published: false / needsPublish: true**, 28 knowledge items, no tools/tasks/skills,
  1 guardrail (disabled). Shared **tenant-wide with the All Users group** (Owner, Admin,
  Editor, Member roles).
- `Assurant RBAC | Document Assistant` e_6b0d5380dfeb7c2b38a396c4 — published v4. One
  tool, `Search_Documents` (ai-agent action `e_6b0e76d6466277122d78da35` →
  automation 6b0e75dd7e83be583bae682a). Instructions: answer only from returned
  passages, name documents, never guess.
- `Assurant Astra | Assistant` e_6b0e82ddf778261c39df8a92 — published v11.

### 3.5 Knowledge

- Knowledge set `Assurant RBAC | Documents` e_6b0d7dfef778261c39ca2c79 — version 2,
  **0 sources, 0 agents**, embedding model `e_6a1402b4a2c65428acbba69a` (strategy) and
  `e_68c1da4aaaf70b56245d54fe` (set-level), GraphRAG off, PII masking off, max chunk 512.
- 28 `knowledge` records sit on the **retriever agent** (not in the set): 15 COMPLETED,
  4 SYNCING, 9 FAILED.

### 3.6 Other platform pieces

- Context graphs: none (`totalHits: 0`).
- API gateway groups: 7 tenant-wide, **none built for this app**.
- Connections relevant to the app: OpenAI "OpenAI - Assurant" `6ab0ea8cd5d654732b141bb3`,
  Google Vertex AI "UnifyApps Vertex AI Connection for Gemini" `68cd293692f84e12c9d15fd4`.
- Documents are shared with the **All Application Users** group `6b0abf41fc0d3b7d9ef11670`
  (5 users); admin gate uses team **Knowledge Managers** `6b0d9cced9cc1076e6f8fd12` (2 users).
- No deployment environment named assurant-uat exists in this run (only aif-deploy-eng,
  aif-deploy), so nothing about infrastructure could be read.

## 4. The document uploading → indexing → RBAC pipeline (during a user query)

### 4.1 Upload (Knowledge Manager)
1. React form → data source **Save Document** (callable 6b0abb8c).
2. Assert Admin runs first (session team check).
3. Input checks: title ≤300, description ≤4000, ≤200 user groups, ≤50 custom conditions;
   a new document needs a file; extensions limited to pdf, docx, pptx, xlsx, png, jpg,
   jpeg, gif, webp, bmp, tif, tiff with matching MIME. Codes: `RBAC_EMPTY_AUDIENCE`,
   `RBAC_FILE_TYPE`, `RBAC_UNKNOWN_GROUP`, `RBAC_GROUP_NAME_TAKEN`.
4. The system group **Everyone** `e_6b0fd6acf778261c39010f96` in `userGroupIds` is
   rewritten to `customConditions [{__allEmployees__: true}]` (the public access group).
5. Custom conditions are resolved through **Resolve Conditions → Resolve Document
   Group**, which get-or-creates the Access Group.
6. The record is written: `status ACTIVE`, `source UPLOAD`, `accessGroupIds` = union of
   the selected groups' accessGroupIds + customAccessGroupIds, `uploadedBy`.

### 4.2 Indexing
7. Storage trigger **Sync Document Knowledge** fires on any Document change. When status
   is ACTIVE and the file source differs from `indexedFileSource` (its own write-back is
   excluded), it:
   - reads the knowledge set for its embedding model;
   - creates a `knowledge` record granted to `ai_agent/RBAC_RETRIEVER_AGENT_ID` (no
     knowledge set), `sourceType FILE`, `enabled true`, `skipIndexRBAC false`;
   - disables the previous knowledge id on file replace;
   - writes `knowledgeId`, `indexedFileSource`, `knowledgeSyncStatus = SUBMITTED` back.
   On delete it disables the knowledge. It never blocks the save.
8. **Sharing Sync** runs every 5 minutes (`*/5 * * * *`, UTC, sequential). It
   (a) shares every knowledge whose `accessibleTo` is the retriever agent with the All
   Application Users group (Member role), and (b) picks Documents with
   `knowledgeSyncStatus = FAILED`, caps at 3 attempts each and 20 per run, and calls
   **Retry Document Sync**, which resets `indexedFileSource` to the sentinel `RETRY`,
   sets `knowledgeSyncStatus = PENDING` and bumps `knowledgeRetryCount`.

### 4.3 Query time (two independent fail-closed gates)

**Gate A — pre-filter, in `Search Documents`** (the agent tool `Search_Documents`):
- reads the caller's email from the server session, lowercased; `viewAsEmail` is honoured
  only after Assert Admin passes for the real user;
- non-admin: reads the caller's **User Access** row. No row → it calls **Compute User
  Access** once and re-reads. Still no row, status ≠ ACTIVE or no groupIds → **no groups,
  nothing returned** (never "everyone");
- pages every ACTIVE Document with `knowledgeSyncStatus = SUBMITTED` and a knowledgeId,
  keeps those whose `accessGroupIds` intersect the caller's `groupIds`, drops
  `ZZ_TEST_KNOW_` knowledge ids, and stops with an error above 10,000 allowed documents;
- calls `Fetch Relevant Knowledge Chunks` with **only those knowledge ids**;
- keeps only chunks whose knowledge id is in the allowed set, attaching document titles.

**Gate B — post-retrieval filter, `Knowledge Chunk Filter`**, bound to callable
interface **"Chunk Post Retrieval Filtering" `69b010bfbfbae7087f011979`**:
- fires as an app event (`callables_from_interface`), reads `viewAsEmail` from session
  variables;
- resolves the asker exactly as Gate A (including the Compute-User-Access-once path);
- reads the ACTIVE Documents of the chunk knowledge ids and keeps a chunk only when the
  document's `accessGroupIds` overlap the asker's `groupIds`; an admin with no viewAs
  keeps every chunk of an ACTIVE document;
- any error returns an **empty** list — empty never means everyone.

### 4.4 Where user access comes from
`Ensure My Access` at login → `Compute User Access` → `Get User Attributes` (mock) →
`Normalize Attributes` (Field Catalogue) → `Match Rules` (all Access Groups) → upsert
`OBJ_rbac_user_access` by email, `lastSource LOGIN`. `New Group Backfill` closes the race
for groups created mid-run. `Nightly Reconcile` (02:00 UTC) would refresh everyone daily
and mark not-found/terminated users DELETED — **it is saved but not deployed**.

## 5. Bugs, caveats and open issues

1. **Nightly Reconcile is not deployed.** User access is only recomputed at sign-in and
   on new-group backfill, so joiners/leavers and HR attribute changes stay stale for
   anyone who does not log in. *Fix:* deploy it (it is written and its only open cost is
   the run logging level), or add a targeted "recompute for these emails" call.
2. **Get User Attributes is a mock.** 24 hard-coded test users plus admin emails
   answering as `us.worker`. Terminations and attribute changes are not real.
   *Fix:* replace the lookup step with the Workday call, with a timeout and retries, as
   the workflow's own description says; keep the interface identical.
3. **Indexing is broken tenant-wide.** 9 knowledge records FAILED and 4 stuck SYNCING,
   all with an **empty `knowledgeSyncError`**. The solution memory records the cause: the
   only active embedding model (Text-Embedding-3-Large, OpenAI) has no credits and the
   other embedding cards have no live connection. *Fix:* attach a funded embedding
   connection and re-run the syncs; populate the sync error so failures are diagnosable.
4. **One document is invisible to search.** `Assurant Workday Fields for REID v2 MVP` is
   ACTIVE with **no knowledgeId and no knowledgeSyncStatus**, so the pre-filter skips it.
   *Fix:* re-save it (or write knowledgeId back) so the trigger runs.
5. **Duplicate documents.** Three titles exist twice — "Canada Claims Hub Facilities
   Update Memo", "Canada Claims Hub Office Interior Guide", "Mexico Operations Office
   Interior Guide" — one copy with a category and one without, by different users. Users
   see two copies and the older one may index over the newer. *Fix:* de-duplicate and add
   a uniqueness guard on (title, status) in Save Document.
6. **Orphan knowledge records.** Documents accumulate several knowledge rows (e.g.
   "Canada Claims Hub Office Interior Guide" has COMPLETED + SYNCING(disabled) + FAILED);
   several FAILED rows are still `enabled: true` while a newer COMPLETED row serves the
   same title. *Fix:* a small reconciliation that disables every knowledge whose id is
   not the Document's current `knowledgeId`.
7. **Test data inside the answer path.** `ZZ_TEST Everyone` and the `ZZ_LOOP_*` sample
   documents are ACTIVE and fully indexed; only the pre-filter path strips
   `ZZ_TEST_KNOW_`-prefixed knowledge ids, the post-filter does not. *Fix:* delete or
   archive the ZZ_* documents, or apply the same prefix rule in the chunk filter.
8. **Leftover test handlers on the same interface.** `Knowledge Chunk Filter Test Copy`,
   `Search Documents Test Copy` and `Spike Chunk Filter` all exist, and the "Spike" copy
   implements the live post-retrieval interface `69b010bfbfbae7087f011979` alongside the
   real filter. *Fix:* decide which one is bound and delete or unpublish the rest; the
   two "(delete me)" ERIN automations go with them.
9. **The retriever agent is unpublished but live.** `needsPublish: true` on
   `Assurant RBAC | Document Retriever`, yet automations call it by id on every search.
   *Fix:* publish it, or record why it is intentionally unpinned, so a future publish
   does not silently change retrieval behaviour.
10. **The retriever agent is shared tenant-wide** with the All Users group (Owner, Admin,
    Editor, Member) even though its own description says never share or attach it.
    *Fix:* remove the tenant-wide share; the knowledge grants to the agent do not need it.
11. **The knowledge set is empty by design but looks misconfigured.** `Assurant RBAC |
    Documents` has 0 sources and 0 agents; the real knowledge hangs off the agent. It is
    read only for its embedding model. *Fix:* either attach the knowledge to the set and
    point the retriever at it, or state plainly in the solution that the set is a model
    holder only.
12. **`RBAC_ADMIN_EMAILS` is a second, stale admin model.** Assert Admin no longer reads
    it, but Get User Attributes and the Knowledge-Issue automations still do, and its
    value (ab@unifyapps.com, version 11) is one address while the real gate is a team of
    two users. *Fix:* decide one source of admin truth and delete or clearly document the
    other.
13. **The app has no landing page.** Navigation `defaultPageId` is `/pec`, which is not a
    page of the platform record, and the tool reports "the app opens no page there and
    its Overview cannot load". *Fix:* set the default page or point it at the code app's
    own route; this is a platform-side navigation setting on a code app.
14. **No git repository is linked.** `gitLinked: false`, "work only on main": no pull
    requests, no review, and rollback only by re-publishing an older commit.
    *Fix:* link the Code Builder repo to a git remote.
15. **CSP is report-only and permissive.** `Content-Security-Policy-Report-Only` with
    `'unsafe-inline'`, `'unsafe-eval'`, `http://localhost:*` and a truncated host
    (`https://browser-intake-.`) in `connect-src`. *Fix:* tighten and switch to enforcing
    once the app's own origins are listed.
16. **Empty `knowledgeSyncError` on every failure** — the retry loop cannot tell a credit
    failure from a missing file. *Fix:* write the provider error onto the document.
17. **Cancelled uploads stay in storage**, and the original file name is not kept (Edit
    shows only the file type) — both already noted in the solution memory. *Fix:* store
    `file.originalName`, and delete the blob when the form is abandoned.
18. **The retry path can re-trigger itself.** `Retry Document Sync` writes
    `indexedFileSource = "RETRY"`, which is not the file source, so the storage trigger is
    eligible again; only Sharing Sync's cap of 3 tries stops a loop. *Fix:* make the
    trigger ignore its own retry sentinel explicitly.
19. **The live-app sign-in loop** (memory, unproven): after a successful password sign-in
    the published app returns to `/login`. Only the tenant-default PASSWORD provider
    exists; there is no app-scoped or SSO provider. *Fix:* needs a platform answer on how
    a published code app accepts a session — not something the app can solve.
20. **Search Documents fails above 10,000 allowed documents** by design and returns
    `COMPLETED_WITH_FAILURE`; today it holds 26 documents, so this is a scale caveat
    rather than a live bug. *Fix:* move the allow-list to a shared or cached computation
    before the library grows.
21. **Query-time access is decided twice** (pre-filter and post-filter) with the same
    rules in two places. It is safe (both fail closed) but a rule change must be made
    twice. *Fix:* keep one, or generate both from one definition.

## 6. Unverified

- The React source of the code app: `get_branch_codebase` answered "The codebase was
  downloaded but not written: The path argument must be of type string. Received null"
  for every branch/path combination tried, so the exact screens, routes and client-side
  role gating were not read. Everything above about screens comes from the data-source
  names and the publish notes.
- Test Studio: the app has no suites, so nothing was run (and nothing was changed that
  would require it).
- Deployment/infrastructure: no assurant-uat environment exists in this run.
- Whether the Knowledge-Issue *Astra*-raised rows are excluded everywhere: List Knowledge
  Issues filters to `raisedByType = PEC_EXPERT`; the direct object read shows only
  PEC_EXPERT rows today.

## 7. Status

Read-only. Nothing was created, changed, published or deployed. One tenant read returned
CONFIRM_REQUIRED-class data (record counts) read only; no delete was attempted.
