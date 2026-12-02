
---
title: 'Permissions (access control) — the stored permission-group map that gates who can see a block or reach a data source'
type: reference
surface: concept
---

# Permissions (access control) — the stored permission-group map that gates who can see a block or reach a data source

Access on a block or a data source is stored as a PERMISSION-GROUP MAP.
It is not a role name, not a boolean, and not a condition object. This
sheet is the shape of that map, how you resolve what goes in it, how you
set it, and — most importantly — how it decides who gets in, because the
rule cuts the opposite way from how it reads.

## The stored shape

The same shape lives in two places:

- a block, at `block.permissions` (a block-root key, a sibling of
  `component` and `visibility` — never under `content` or `appearance`)
- a data source, at `advancedOptions.permissions`

```json
{
  "<permission group id>": ["<permission name>", "<permission name>"],
  "<permission group id>": ["<permission name>"]
}
```

The KEY is a permission group's id. The VALUE is a list of permission
NAMES from that same group. Both are exact platform identifiers, and
neither is forgiving. The check asks whether the signed-in user holds
this group and every name listed under it, so an id or a name that does
not exist is a requirement nobody can meet: the block is hidden from
everyone, and nothing is reported.

## The names are per-group — there is no VIEW/EDIT vocabulary

The permission names are NOT a fixed global set. Each group defines its
own list. One group might grant `VIEW` and `EDIT`; another might grant
`READ`, `WRITE`, `APPROVE`; another something else entirely. So you can
never write a name from memory — `["VIEW"]` is a guess unless you have
seen that this group defines `VIEW`.

Resolve both the id and the names with **`get_permission_group_options`**.
It returns every group in this app as `{ id, name, standard, permissions:
[{ name, displayName }] }`. Match the user's words to a group by its
`name`; `displayName` is the label a person sees for each permission.
Write the group's `id` and the permission `name`s back verbatim.

## How to set it

Blocks — through `update_blocks`, path `permissions`, a whole-object
write:

```json
{ "blockId": "b_report", "ops": [
  { "op": "set", "path": "permissions",
    "value": { "pg_managers": ["VIEW"] } } ] }
```

Data sources — through `update_data_sources`, `set.settings.permissions`,
the same map shape:

```json
{ "id": "e_orders", "set": { "settings": { "permissions": {
  "pg_managers": ["VIEW"] } } } }
```

To remove all restriction, `unset` the block's `permissions` path (or
write an empty `{}` on either surface). Both mean the same thing — see
below.

## What absent and empty mean

- **No `permissions` key at all, or `{}`** → EVERYONE can access. This is
  the default, and removing access means getting back to it.
- **`{ "pg_x": [] }`** (a group with an empty name list) → that group
  requires NOTHING. It is present but imposes no restriction. This is not
  the same as leaving the group out, but the access result is the same:
  no gate from it.
- Only a **non-empty name list under a group** actually restricts.

## The rule reads backwards from how you set it

This is the part that gets configured wrong. The map is a set of
requirements that must ALL be met:

- **Across groups:** every group listed must be satisfied. Two groups in
  the map means the user must be in BOTH.
- **Within a group:** every name listed must be held. `["VIEW", "EDIT"]`
  means the user needs VIEW *and* EDIT, not either.

So adding a group NARROWS access — it never widens it. "Let managers and
admins see this" is a trap: writing `{ "pg_managers": ["VIEW"],
"pg_admins": ["VIEW"] }` requires someone to be in BOTH groups, which is
almost never what was meant and often locks everyone out. If the intent
is "managers OR admins", that is a single group that contains both, or a
choice the user has to make — not two entries.

## Confirm before you write

The user will usually under-specify. "Only admins", "restrict this to the
finance team", "make it internal" name a GROUP by rough description, not
by id, and never name the permission within it. Do not guess your way
from those words to a map.

1. Call `get_permission_group_options` and read the real group names.
2. Match the user's words to a group. If one clearly fits, use it. If
   several could fit, or none does, **ask the user which group** — show
   them the names you found. A wrong group here is invisible until the
   wrong person is let in or the right person is locked out.
3. Before writing, echo back the exact effect in plain words: "this will
   let only people in *Finance Managers* with *View* see the block;
   everyone else will not see it." Confirm, then write.
4. If you are writing more than one group, say so explicitly — the user
   needs to know it means AND, because it usually reads as OR.

## How a permission group reaches a real user

A group alone decides nothing — nobody "holds" a group directly. The chain is:

**Permission Group** (this sheet) → granted on a **Role**, as that Role's own permission-group
map → that **Role** given to a **User or Team**, via a **RoleMapping**.

So "only finance managers should see this" needs all three links written, in order, not just the
block's `permissions` map:

1. Create or reuse the group here (`get_permission_group_options`,
   `apply_permission_edits`).
2. Grant that group on the Role finance managers hold, with `apply_role_permission_edits`.
   Resolve the Role first with `get_role_options`. This writes the SAME shape as a block's
   `permissions` — `{ <group id>: [<permission name>, ...] }` — but onto the Role's own map, not
   onto a block or data source.
3. Give that Role to the actual people, with `apply_role_mapping_edits`, naming a user (by email,
   id, or exact name) or a team, plus the Role. This REPLACES the set of Roles that person or
   team holds in the scope you write to — a Role they already hold and leave out is removed.
4. Only now does setting the group on a block (`permissions`) or a data source
   (`advancedOptions.permissions`) actually gate anyone: the group has to be reachable through a
   Role a real person holds, or it restricts access to nobody.

A Role's own permission-group map can hold groups from several different apps at once — one set
per app whose "Roles > Application" tab someone has used — so `apply_role_permission_edits`
always takes an `appId` and only ever touches that app's groups on the Role; groups from other
apps are left exactly as they were.

`apply_role_mapping_edits` can scope the grant two ways: omit `appId` for a TENANT-WIDE Role
assignment (what Settings > Users saves), or pass it to scope the same person's Role to one app
only, mirroring the Roles > Application tab's own per-app grant.

**Creating a group here does nothing on its own.** It has no effect on who can access anything
until some Role grants it and some RoleMapping gives that Role to a person. A block set to require
a brand-new group with no Role granting it yet is set to be invisible to everyone, including its
own maker testing it live.

## Hiding a block is not protecting its data

A block's permissions and a data source's permissions are enforced in
different places, and this catches people out:

- **A block's `permissions` only HIDE the block in the running app.** The
  block renders as nothing for a user who is not permitted. It does NOT
  stop the block's data source from loading — the data is still fetched,
  just not shown. And it has no effect in the builder preview at all: a
  maker always sees the block while editing, so you cannot test a block
  permission by previewing it.
- **A data source's `advancedOptions.permissions` are enforced by the
  backend.** This is the real gate on the DATA.

So "only finance should see these numbers" usually means setting BOTH:
the block, so the UI hides, and the data source behind it, so the numbers
never leave the server for anyone else. Setting only the block leaves the
data reachable; ask the user whether they mean to protect the view or the
data, and set the data source too when it is the data.

## Traps

- **A bare array is the silent-killer shape.** `permissions` is a MAP of
  group id → names. Writing `["VIEW"]` (a name list with no group) is
  refused now, but the deeper trap is writing a plausible map with a
  group id or name that does not exist: it is accepted, and it locks
  EVERYONE out. `hasAccess` fails on any group the user does not hold,
  and nobody holds a group that is not real. Nothing is reported.
  Resolve ids and names first.
- **Absent means open, not closed.** Leaving `permissions` off does not
  make a block private — it makes it visible to everyone. Restricting
  requires writing a real entry.
- **You cannot verify a block permission in the builder.** It only
  applies in the deployed app, and only in the running (not preview)
  view.

## See also

- `concepts/blocks.md`
- `ai-editing/condition-objects.md`
- `concepts/data-source-settings.md`
- `concepts/data-binding/user-context.md` — who the visitor is at runtime, which
  is what a permission condition on the page side is usually written against.
