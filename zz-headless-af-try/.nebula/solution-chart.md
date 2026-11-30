Tenant ai-factory.engineering.unifyapps.com · solution "zz-headless-af-try" (e_6b0d8beb6e722b2130100d89)

```mermaid
flowchart LR
  n1["app zz af team desk · zz-af-team-desk"]
  n2["page global-page-of-zz-af-team-desk · e_global_zz-af-team-desk"]
  n3["page Tickets · e_6b0dac536169ec117451ddcf"]
  n4["data source ticketsFetch · e_6b0dac926e722b213011eea3"]
  n5["automation zz af try ticket intake · 6b0d8fdeb08114489581493f"]
  n6["automation zz af team echo · 6b0d93d242c91b76d3465b99"]
  n7["automation zz af team ticket intake · 6b0d94cd02888121f0efc89b"]
  n8["automation zz af chat ticket intake · 6b0d9f2002888121f0f07753"]
  n9["object zz_af_try_ticket · obj_o8t8x"]
  n10["object zz_af_team_ticket · obj_8ihei"]
  n11["object zz_af_chat_ticket · obj_wdeis"]
  n12["AI agent zz af team helper · e_6b0dae83331ccc395ada16f2"]
  n1 --- n2
  n1 --- n3
  n3 --- n4
  n4 -->|storage read| n11
  n5 -->|storage write| n9
  n7 -->|storage write| n10
  n8 -->|storage write| n11
```
