---
nebula: 3
mode: "sonic"
format: "spec"
title: "Orbit Admin Panel"
touches: [{"kind":"object","name":"orbit_admin_product_manager"},{"kind":"object","name":"orbit_admin_teams"},{"kind":"object","name":"orbit_admin_business_segment"},{"kind":"object","name":"orbit_admin_product_group"},{"kind":"automation","name":"OrbitAdmin | New Manager"},{"kind":"automation","name":"OrbitAdmin | Edit Manager"},{"kind":"automation","name":"OrbitAdmin | Delete Manager"},{"kind":"automation","name":"OrbitAdmin | New Team"},{"kind":"automation","name":"OrbitAdmin | Edit Team"},{"kind":"automation","name":"OrbitAdmin | Delete Team"},{"kind":"app","name":"orbit-admin-panel"},{"kind":"page","name":"Admin"}]
askBeforeDeploy: true
releaseYes: [{"action":"deploy","kind":"automation","name":"OrbitAdmin | New Manager"},{"action":"deploy","kind":"automation","name":"OrbitAdmin | Edit Manager"},{"action":"deploy","kind":"automation","name":"OrbitAdmin | Delete Manager"},{"action":"deploy","kind":"automation","name":"OrbitAdmin | New Team"},{"action":"deploy","kind":"automation","name":"OrbitAdmin | Edit Team"},{"action":"deploy","kind":"automation","name":"OrbitAdmin | Delete Team"},{"action":"publish","kind":"app","name":"orbit-admin-panel"}]
acceptedAt: "2026-12-03T16:23:20.040Z"
acceptedBy: {"clientId":"dd3575d3-7334-475c-95b6-82f1cf756d1a"}
planIds: ["e_6b119778898fbe17e1b6c40a"]
latestPlanId: "e_6b119778898fbe17e1b6c40a"
planId: "e_6b119778898fbe17e1b6c40a"
---
# Orbit Admin Panel

## Requested outcome
An admin opens a standalone Admin Panel app on orbit.uat.unifyapps.com and manages users, teams and their associations in one place. They can create, edit and delete a user or a team, and every action tells them plainly whether it worked. The app is independent: it has its own objects and its own automations, and nothing on aarti-industries or on Orbit's existing sales-iq-agent is touched.

## Touches
- object · orbit_admin_product_manager · new
- object · orbit_admin_teams · new
- object · orbit_admin_business_segment · new
- object · orbit_admin_product_group · new
- automation · OrbitAdmin | New Manager · new
- automation · OrbitAdmin | Edit Manager · new
- automation · OrbitAdmin | Delete Manager · new
- automation · OrbitAdmin | New Team · new
- automation · OrbitAdmin | Edit Team · new
- automation · OrbitAdmin | Delete Team · new
- app · orbit-admin-panel · new
- page · Admin · new

## Contract
- object · create · orbit_admin_product_manager: fields ManagerName string, Email string, Username string, userid string (unique key), team_ids array of string, Teams array of string, BusinessSegment array of string, LocalProductGroups array of string, ExportProductGroups array of string, SQL boolean, business_head boolean
- object · create · orbit_admin_teams: fields team_name string (unique key), team_id string (unique key), manager_userids array of string, product_managers array of string, business_segment array of string, product_groups array of string, LocalProductGroups array of string, ExportProductGroups array of string, BusinessHeadName string, BusinessHeadEmail string
- object · create · orbit_admin_business_segment: fields Business_Segment string (unique key), Product_groups array of string, LocalProductGroups array of string, ExportProductGroups array of string, BusinessHeadName string, BusinessHeadEmail string
- object · create · orbit_admin_product_group: fields Products string (unique key, required)
- record · seed · orbit_admin_product_manager: 5 rows, all standalone with no platform user behind them: Ada Lovelace / ada.lovelace@orbit.test / ada / team_ids [] ; Grace Hopper / grace.hopper@orbit.test / grace / team_ids [] ; Alan Turing / alan.turing@orbit.test / alan / team_ids [] ; Katherine Johnson / katherine.johnson@orbit.test / katherine / team_ids [] ; Radia Perlman / radia.perlman@orbit.test / radia / team_ids []
- record · seed · orbit_admin_teams: 2 rows: Platform Engineering / team_id team_platform_eng / manager_userids [] ; Data Science / team_id team_data_science / manager_userids []
- record · seed · orbit_admin_business_segment: 2 rows: Industrial Products / ExportProductGroups [] ; Consumer Goods / ExportProductGroups []
- record · seed · orbit_admin_product_group: 4 rows: Pumps, Valves, Seals, Filters
- app look · orbit-admin-panel: a calm internal operations console, one brand blue accent on a near-white page, no decoration · light because a platform administrator sits at a desk in an office all day · use daily because the team opens it several times a shift to fix user and team records · primary #2563EB / #1D4ED8 / #1E40AF · page #F8FAFC · surface #FFFFFF / #F1F5F9 · text #0F172A / #64748B · borders #E2E8F0 / #CBD5E1 · status #166534 / #92400E / #991B1B · font Geist (clean neutral UI) · type 12 / 14 / 20 / 30 · weights 400 / 600 · radius 6px / 8px / 12px · compact · gaps 16 inside / 32 between · groups cards · depth borders · icons Lucide outline at 16px · bold the Users table that leads the page, searchable, with team chips on every row · motion a 150ms fade on modal open and toast only · brand none named · not dark theme with neon accents because that fits any dashboard demo, not a daytime records console · leads the Users table
- job · Admin: for a platform administrator, at a desk, several times a day · answers who are the users and what teams are they on?; which teams exist and who is on them?; what business segments and product groups are configured?; did my create/edit/delete actually save? · main action create, edit or delete a user or a team · states nothing configured yet, loading, could not load, save failed · signals a save that failed: the error toast names the reason returned by the automation
- design · Admin:
  - lead · Users: a tab holding a searchable table of people — name, email, username, and their team chips — with a New user button, and Edit and Delete on each row · serves answers 1, main action
  - support · Teams: a tab holding a searchable table of teams — team name, member count, and the manager chips — with a New team button, and Edit and Delete on each row · serves answers 2
  - support · Business Segments: a tab holding a table of business segments with their product groups · serves answers 3
  - quiet · Nothing configured yet: a short centred line with the New user or New team button, shown in a tab holding no rows · serves states (nothing configured yet)
  - later · Create or edit user: a modal with Name, Email, Username, and a team multi-select, opened from New user or a row's Edit · serves main action
  - later · Create or edit team: a modal with Team name and a manager multi-select, opened from New team or a row's Edit · serves main action
  - later · Confirm delete: a short confirmation dialog naming the row, opened from a row's Delete · serves main action
- state · orbit-admin-panel: selectedTab in app variable · written by Admin · read by Admin; searchText in local storage · written by Admin · read by Admin

## Business rules
- Every association is stored twice: ids in team_ids / manager_userids (the source of truth) and names in Teams / product_managers (the display copy). Names are always derived from the ids.
- Deleting a team removes that team's id from every user's team_ids and its name from every user's Teams, and leaves those users active.
- Deleting a user removes that user's id from every team's manager_userids and their name from every team's product_managers.
- Every write automation returns a `res` string: `ok` on success, otherwise a plain reason. A blank required input is refused before any write.
- The app never reads or writes any object or automation outside the four orbit_admin_ objects and the six OrbitAdmin automations.
- No platform-event trigger is used: nothing here reacts to Orbit's real users or groups.

## Ready when
- The four objects exist on orbit.uat.unifyapps.com with the fields above and the seed rows.
- Deploy OrbitAdmin | New Manager
- Deploy OrbitAdmin | Edit Manager
- Deploy OrbitAdmin | Delete Manager
- Deploy OrbitAdmin | New Team
- Deploy OrbitAdmin | Edit Team
- Deploy OrbitAdmin | Delete Team
- A person can open the Admin page and see the Users, Teams and Business Segments tabs with the seeded rows.
- Creating a user in the panel adds a row to orbit_admin_product_manager and shows a success toast.
- Creating a team in the panel adds a row to orbit_admin_teams and shows a success toast.
- Editing a user or a team saves and the table shows the new values.
- Deleting a team removes it from its users, and those users stay active.
- Deleting a user removes them from every team's member list.
- A refused action shows an error toast carrying the reason returned by the automation.
- Publish orbit-admin-panel

## Assumptions
- Check this: the app is a no-code app; the request did not name code or React, and the original is mode config.
- Check this: the app id orbit-admin-panel was free on Orbit when read; re-check before creating.
- Check this: sample users and teams are standalone rows, not platform users; the person asked for sample data and for nothing to touch Orbit's real users.
- Check this: automation names use the OrbitAdmin | prefix, as the person confirmed.
- Check this: associations use id fields with name copies, which is the gap fix the person asked for.
