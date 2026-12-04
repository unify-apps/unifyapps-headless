# Orbit Admin Panel — live page read (read-only)

Tenant: orbit.uat.unifyapps.com · App: orbit-admin-panel · Page: /admin (e_6b11a39e898fbe17e1b7bce4)
Preview: https://orbit.uat.unifyapps.com/p/0/interfaces/orbit-admin-panel/preview/admin
Date: 2026-12-04 ~03:56–04:00 UTC. Desktop 1440px.

## Evidence
- shots-review-gap/page-1680.png (1680x945) — ua-browser, outcome passed
- shots-review-gap/page-1440.png (1440x834) — ua-browser, outcome passed
- shots-review-gap/admin-1440-final.png (1440x900) — ua-browser, outcome passed
- platform browser snapshots/act evidence ev_be3327_* (walk)

## Proof table

| Part | Expected | Actual | Evidence | Verdict |
|---|---|---|---|---|
| 1. Load at 1440px | renders, no console errors | HTTP 200, title "Orbit Admin Panel · Admin"; consoleErrors: [] at load; 0 page errors | page-1440.png, page-1680.png; BrowserLogs console | PASS |
| 2. KPI strip | labelled numeric values | Total Users 5 · Total Teams 2 · Business Segments 2 · Assigned Memberships 5 — all real numbers, none empty/NaN | page-1440.png; snapshot e52/e57/e62/e67 | PASS |
| 3. Users table | rows render | 5 rows: Radia Perlman, Katherine Johnson, Alan Turing, Grace Hopper, Ada Lovelace. Headers: Name, Email, Username, Teams, Actions | page-1440.png; snapshot | PASS |
| 4. New user modal | fields, close, save/cancel, fits 1440 | Title "New user"; fields Name*, Email*, Username, Teams (multi-select "Choose one or more teams"). Close button present. Buttons Cancel + "Save user". Fits the viewport, no clipping seen | snapshot ev_be3327_20261204035707712 | PASS |
| 5. Row Edit | pre-filled | Title "Edit user"; Name "Radia Perlman", Email "radia.perlman@orbit.test", Username "radia", Teams chip "Platform Engineering". Pre-filled, not empty | snapshot ev_be3327_20261204035714630 | PASS |
| 6. Submit New user empty | validation errors, word for word | "Name is a required field." / "Enter a name of at least 2 characters." / "Email is a required field." / "Enter a valid email address." Also 1 console error: "Form is not valid @ https://cdn.unifyapps.com/static/uat/v3/_next/static/chunks/2ii-rd21x9blh.js:2" | snapshot ev_be3327_20261204035734051; BrowserLogs | PASS (with 1 console error) |
| 7. User search | filters, Clear filters appears + works | Typed "grace" → table 5 rows → 1 row (Grace Hopper); "Clear filters" appeared; clicking it cleared the field and restored 5 rows. Filtering was immediate, no reload | snapshots e743/e802, e1014 | PASS |
| 8. Row Delete | confirm names record, cancel with Keep row | Modal "Delete this row?" + "This removes Radia Perlman for good. This cannot be undone." Buttons Close / Keep row / Delete row. "Keep row" closed it, row still present | snapshot ev_be3327_20261204035749466 | PASS |
| 9a. Teams table | rows render | 2 rows. Headers: Team, Members, Managers, Actions | snapshot e1069 | PASS |
| 9b. New team modal | fields | Title "New team"; Team name* , Managers ("Choose one or more managers"); Close, Cancel, "Save team" | snapshot ev_be3327_20261204035801583 | PASS |
| 9c. Teams search | filters + clear | Typed "data" → only Data Science row; "Clear filters" appeared | snapshot e1282 | PASS |
| 9d. Team Delete | confirm names record | "Delete this row?" + "This removes Data Science for good. This cannot be undone."; "Keep row" cancelled | snapshot ev_be3327_20261204035818007 | PASS |
| 9e. Team Edit | pre-filled | Title "Edit team"; Team name "Data Science"; Managers chips Alan Turing, Katherine Johnson | snapshot ev_be3327_20261204035826247 | PASS |
| 10. Business Segments | table renders; add/edit/delete present? | 2 rows: Consumer Goods (Seals, Filters), Industrial Products (Pumps, Valves). Headers: Business segment, Product groups. Search box + Product group filter present. NO New/Add button and NO row Edit/Delete actions — MISSING | admin-1440-final.png; snapshot e1462 | FAIL (no CRUD controls) |
| 11. Team member counts | live numbers | Members column: Data Science 2, Platform Engineering 3 — real numbers, not blank. "Managers" column lists Alan Turing + Katherine Johnson (Data Science) and Ada Lovelace + Grace Hopper + Radia Perlman (Platform Engineering) — same people as the member set | snapshot e1069 | PASS (see observation) |
| 12. Layout at 1440 | no clipping/overlap | Both ua-browser shots at 1680 and 1440: 4 KPI cards in a row, all 5 user columns incl. Actions inside the card, nothing clipped or overlapping | page-1440.png, page-1680.png | PASS |

## Observations / gaps
- 10: Business Segments has no way to add, edit or delete a segment or a product group from the UI. Only search and a Product group filter.
- 6: saving an invalid form raises one console error, "Form is not valid" (chunk 2ii-rd21x9blh.js). The validation messages themselves are correct.
- 11: the Teams "Managers" column shows every team member, not a distinct subset of managers, and the Members count equals the number of names listed. May be intended (picker seeded with members) but reads as a mismatch.
- The Users "Team" filter combobox shows "All teams"; the Teams tab filter combobox placeholder also reads "Any team" while its label is "Membership".
- No console errors on plain load.

## Not checked
- Teams tab "Membership" filter option behaviour beyond opening.
- Business Segments "Product group" filter option behaviour.
- Saving a valid record (would write to the tenant — never clicked).
