# EB-7900 — Remove the icons from the project detail tabs

## Requested outcome
On qa.unifyapps.com, the no-code app "Axis No Code 🚨 DO NOT TOUCH 🚨" (id axis-no-code) serves
atlas.unifyapps.com. Its page "Project Details" (id e_6a89a3db31696e1ce46432c4) carries the
project tab strip "projectTabStrip" (b_dQ6Tt) with the two tabs "tabOverview" (b_ksKR0) and
"tabIssues" (b_i6G7F). Ticket EB-7900 asks that the icons be removed from those project detail
tabs, so each tab reads as its label only, with everything else on the page unchanged.

## Touches
- page · Project Details · existing (e_6a89a3db31696e1ce46432c4, app axis-no-code)

## Ready when
- Both project detail tab items (tabOverview b_ksKR0, tabIssues b_i6G7F) render the label only —
  no icon element in either tab — proven by a read-back of the page outline and by the live page
  picture the app builder takes.
- The tab order, labels, active/inactive colour rules, active-tab border rule, tab click events
  (drawer hide, tab URL parameter, last-tab local storage), the tab panes and the rest of the
  Project Details page are unchanged and read back the same as before.
- If the read shows the two tab items never held an icon, the task changes nothing and reports it.
- Nothing is published: the app stays on its current draft version.
