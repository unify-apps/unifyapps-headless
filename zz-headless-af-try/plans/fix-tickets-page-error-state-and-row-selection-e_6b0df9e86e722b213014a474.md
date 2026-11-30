---
nebula: 3
specId: "e_6b0df9e86169ec1174547db4"
mode: "sonic"
title: "Fix Tickets page error state and row selection in zz af team desk"
owner: {"clientId":"bc726775-17a5-4a20-b089-f73f8e273b32","email":"shailendra.singh@unifyapps.com","userId":509520}
askBeforeDeploy: true
releaseYes: []
touches: [{"kind":"page","name":"Tickets","id":"e_6b0dac536169ec117451ddcf"}]
reviewEvidence: []
revision: 1
revisionHistory: []
creationId: "c4ecb960-8ebc-41c2-9a43-1ee72e6c3ebc"
pageDesign: 2
createdAt: "2026-11-30T22:34:16.145Z"
runningAt: "2026-11-30T22:34:16.450Z"
runner: {"clientId":"bc726775-17a5-4a20-b089-f73f8e273b32","email":"shailendra.singh@unifyapps.com","claudeSessionId":"aftry6"}
---
## Plan

Goal: Fix Tickets page error state and row selection in zz af team desk

| id | kind | entity | dependsOn | status | attempts |
|---|---|---|---|---|---:|
| t1 | page-layout | Tickets |  | running | 1 |
| t2 | page-review | Tickets | t1 | pending | 0 |

### t1 · Fix F1 error state and F2 row selection on the Tickets page

Body:
Change only the page Tickets (page id e_6b0dac536169ec117451ddcf) in app zz af team desk (zz-af-team-desk).
F1: the page's data source is ticketsFetch (id e_6b0dac926e722b213011eea3). Today the loader Tickets_loading (b_C1zBq) shows only when the source's data is MISSING and its error is MISSING, and the table Tickets_table (b_nHjWq) shows only when data EXISTS. No block is bound to the source's error, so a failed fetch leaves only the heading over an empty body. Add an error state: a short error message block that shows when the source's error EXISTS and hides when it does not, so a failed fetch is explained to the user instead of showing an empty body. Keep the loader and table conditions working as they do now.
F2: the table currently has rowSelection SINGLE with rowActions [] and bulkActions [] and the page has no event chains, so nothing uses a selected row. Set the table's row selection to NONE so rows are not selectable.
Keep everything else as it is: the heading block, the table's columns and their widths, the server paging (paginateBy OFFSET, limit bound to the table page size, offset bound to the table page offset), includeTotalCount, the emptyMessage, the document title and the data source itself. Use theme tokens rather than raw values for anything you add.
Draft only: never publish the app. Read the page's current configuration first and write on the version you read.

Proof: Read the stored page configuration back from the tenant and show that the page now has a block bound to the ticketsFetch error state with a short message, and that the table's row selection is NONE, with the rest of the page configuration unchanged.

### t2 · Review F1 and F2 fixes on the Tickets page from stored configuration

Body:
Read only. Review the stored configuration of page Tickets (page id e_6b0dac536169ec117451ddcf) in app zz af team desk (zz-af-team-desk) after the page-layout change.
Check exactly two things and nothing else.
F1: does the page now show a short error message when the data source ticketsFetch fails? The stored configuration must contain a block whose visibility is bound to the source's error state (error EXISTS) and that renders a short message, and the loader and table conditions must still work as before.
F2: is the table's row selection now NONE (no selectable rows), given that rowActions and bulkActions are empty and the page has no event chains?
For each of F1 and F2 answer fixed or not fixed, quoting the configuration line that shows it. Do not review anything else, make no writes, take no screenshots. At most 12 tool calls.

Proof: A verdict for F1 and a verdict for F2, each fixed or not fixed, each with the configuration line that shows it.

