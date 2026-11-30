Tenant ai-factory.engineering.unifyapps.com · solution "zz-headless-af-try" (e_6b0d8beb6e722b2130100d89)

```mermaid
flowchart LR
  n1["app zz-af-team-desk · zz-af-team-desk"]
  n2["automation zz af try ticket intake · 6b0d8fdeb08114489581493f"]
  n3["automation zz af team echo · 6b0d93d242c91b76d3465b99"]
  n4["automation zz af team ticket intake · 6b0d94cd02888121f0efc89b"]
  n5["automation zz af chat ticket intake · 6b0d9f2002888121f0f07753"]
  n6["object zz_af_try_ticket · obj_o8t8x"]
  n7["object zz_af_team_ticket · obj_8ihei"]
  n8["object zz_af_chat_ticket · obj_wdeis"]
  n2 -->|storage write| n6
  n4 -->|storage write| n7
  n5 -->|storage write| n8
```
