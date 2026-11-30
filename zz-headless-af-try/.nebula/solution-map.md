# Solution map

Solution: `zz-headless-af-try` (e_6b0d8beb6e722b2130100d89) · tenant ai-factory.engineering.unifyapps.com

## Entities

| Kind | Name | Id | Version | Stale |
|---|---|---|---|---|
| app | `zz af team desk` | zz-af-team-desk | 6 | no |
| page | `global-page-of-zz-af-team-desk` | e_global_zz-af-team-desk | 0 | no |
| page | `Tickets` | e_6b0dac536169ec117451ddcf | 4 | no |
| automation | `zz af try ticket intake` | 6b0d8fdeb08114489581493f | 0 | no |
| automation | `zz af team echo` | 6b0d93d242c91b76d3465b99 | 0 | no |
| automation | `zz af team ticket intake` | 6b0d94cd02888121f0efc89b | 0 | no |
| automation | `zz af chat ticket intake` | 6b0d9f2002888121f0f07753 | 0 | no |
| object | `zz_af_try_ticket` | obj_o8t8x | 0 | no |
| object | `zz_af_team_ticket` | obj_8ihei | 0 | no |
| object | `zz_af_chat_ticket` | obj_wdeis | 0 | no |
| ai-agent | `zz af team helper` | e_6b0dae83331ccc395ada16f2 | 1 | no |

## Wiring

| From | Part | To | Via | Fields |
|---|---|---|---|---|
| page `Tickets` | `data source ticketsFetch` | object `zz_af_chat_ticket` | storage read |  |
| automation `zz af try ticket intake` | `node Storage by UnifyApps` | object `zz_af_try_ticket` | storage write |  |
| automation `zz af team ticket intake` | `node Create the ticket record with the given title and status new` | object `zz_af_team_ticket` | storage write |  |
| automation `zz af chat ticket intake` | `node Storage by UnifyApps` | object `zz_af_chat_ticket` | storage write |  |

## Not checked

- ai-agent `zz af team helper` (e_6b0dae83331ccc395ada16f2): its tools are not in the cache (get_agent)
