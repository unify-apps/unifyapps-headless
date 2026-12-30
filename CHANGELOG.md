# Changelog

Notable changes to UnifyApps Headless.

## Unreleased

- `fde-agent` (objects, records, connectors, APIs, people and roles) starts on
  Claude Sonnet in Claude Code, and the main session may pick Haiku or Opus for
  one call. Other agents use their own model of that level: Copilot is told to
  start it with Claude Sonnet 5.5, then GPT-6.2 Sol, then no model, when the
  plan lacks one; Antigravity is asked for its `pro` tier, and runs it on its
  own default if it takes no model in the call; Codex gets GPT-6.2 Sol when
  the account lists it. OpenCode, Kiro and Gemini CLI keep their own default.
- GitHub Copilot: the note that says where the plugin is and what the Claude
  Code tool names in the skills mean there now reaches the model. Copilot
  dropped it, because it reads a hook's text from another place.
- Sign-in is through the browser only. Pasting the `_at` cookie and
  `login.mjs --manual` are gone. `--extra-cookies` takes no `_at`, and saves a
  proxy's cookies also when there is no sign-in yet.
- `/ua:give-feedback` and `session save` are removed.
- The redactor masks more: GitLab, npm, Stripe, SendGrid, Shopify, Azure and
  other prefixed tokens, Slack webhooks, `pwd=` and URL signatures, also at the
  start of a line inside JSON text. Skill publishing refuses these too.

## 0.1.4

- Windows: the plugin's hooks start again when Git for Windows is not
  installed. Claude Code then runs a hook's command line in PowerShell, which
  cannot start a quoted program path, and the installer had written the
  private Node's full path, in quotes, at the start of every hook. On Windows
  every command line now says plain `node` (hooks, the Codex and Kiro hooks,
  the permissions command, the solution guide), the installer puts the private
  Node's folder on the user's PATH and says to reopen terminals and agents, and
  only the servers, which start with no shell, keep its full path.

## 0.1.3

- `/ua:review-loop` now reviews the automations too. Reviewing an app also
  reviews each automation its pages call, for a no-code app and a Code
  Builder app alike, while the critic walks the pages. Naming an automation
  reviews that automation instead of pointing at another command, and naming
  the solution reviews every app and automation it holds. The closing summary
  gives each automation's verdict and report. `--no-automations` leaves them
  out.
- `/ua:automation-review` reviews one automation and every automation it
  calls, from its id or builder link: a verdict (BLOCK, REVIEW,
  PASS-WITH-NOTES or PASS), then findings ranked by severity, each with its
  rule, the step, the evidence and the fix. It checks 64 rules by script,
  adds the platform's Best Practice Check, and judges the rest. It changes
  nothing until you say yes to a fix.

## 0.1.2

- `/ua:ua-security-review` checks the security of a page, automation, object,
  role, API, connector, AI agent or code app, a whole app, or a whole solution,
  and writes a report with a verdict per part (Following, Misconfigured,
  Vulnerable or Not checked), why, and the fix. It changes nothing until you
  say yes to a fix.
- Builders follow 41 more security best practices: API sign-in, keys, rate
  limits and CORS, tokens and sign-in providers, role and team grants,
  certificate checks, run logging, cache keys, file link expiry, content
  security policy, code apps and exports. The code app builder now follows the
  security rules too.
- `/ua:review-loop` reviews a Code Builder app's code, not only its screens.
  The design critic loop gets a code-review step beside the config review: it
  reads the rules Code Builder's own builder writes code by and checks the
  app's source against them and the app's own rules, with no fix. Skipped for
  a no-code app, a deployed address, or `--experience-only`.
- An export the secret scan stops now goes on to the GitHub push step, which lists the masked findings and asks `Push anyway`; a yes pushes exactly as a clean scan does. Before this, the export ended at the scan and offered to drop the flagged assets instead.
- Every GitHub push asks which GitHub target (repository and branch) to push to, from the usable targets in GitHub Bridge, and goes through the `GitHub bridge entry` automation, which gives the run the target's GitHub connection. Before this, it took the exporter's last target, and a push sent to the bridge directly failed with GitHub 404. A scan already `OVERRIDDEN` is not asked again.
- An exported changeset goes to GitHub on a tenant with the Changeset GitHub Bridge, pushed on the server with no download. A clean scan pushes at once to the exporter's last usable target. A blocked scan lists the masked findings and pushes only on `Push anyway`, recorded as Overridden. A push the export automation already queued is reported, not repeated. With no usable target, it says to set one up in GitHub Bridge. Before this, the export stopped at Outbound.

- A changeset draft is saved as soon as the review is done, before the Send or Export question, so it shows in Settings → Change Sets → Outbound with a link in the manifest. Before this, a draft reached the tenant only with the send or export, so seeing it there took explicit words. The bridge now lets a draft save with no password through; a send, an export and a save that sets a password still need the recorded answer. `Change it` updates the same draft, and `Cancel` keeps it.
- An object's records travel when the person asks for them, even on a tenant whose `recordsMovable` flag is false (it only hides the picker in the screens), and `review_changeset` now answers each object's chosen `records` back, so the list passed to the save keeps them.
- `/ua:promote` takes a built app or solution to a paired environment or a
  zip, and only after it passes the checks: each app's config review, a gate
  on the changeset (an automation with no version, scratch and probe assets,
  records from objects holding passwords, codes or cards, a dependency
  review that stopped early) and the platform's secret scan. Anything that
  blocks is written to a report and nothing is sent.
  A scratch or sensitive-records block, which judges by name alone, can be
  kept with the person's reason (`gate.mjs --allow`), recorded in the
  report; every other block still stops the promote. The gate reads only
  paths inside the working folder. After a scan that passed with warnings,
  the output lists the findings.
- The answer to the changeset question is bound to the draft version the
  person saw (`changeset confirm --id <id> --version <v>`). The first send,
  export or password save must pass that version as `expectedVersion`, so a
  draft changed after the yes is not shipped on it.
- A changeset no longer goes out with an automation that has no version.
  The platform failed the whole send or export on one, with
  `sortedVersions is null`.
- A mobile code app can be released from chat. The release skill used to
  refuse a code app because it is never published, and it offered icon,
  splash and push settings that never reach a code app build.
- A mobile code app builder pushes once per task, after the local checks
  pass, instead of pushing to find errors the local checks already show.
- A yes to a delete still counts when you answer more than 30 minutes after
  the question, and a repeated question now says why it has a new id.
- `impact` no longer lists every other AI agent as unknown when one agent
  changes.
- After a tool description changes, the agent builder confirms the change on
  the published agent in a fresh chat, since the refresh can lag.
- Role checks in an automation that runs as an app user are explained, with
  the way that works for app users.
- An API step in a UI test can wait for a result with `until`.
- A firewall in front of your tenant that refuses a call, or a call refused
  while you are still signed in, is no longer reported as "Signed out".
- The loops' old helper skills and the device-pool skill are gone. The loop
  engine, `loop-kit`, holds the only copy, so nothing changes in how a loop
  runs.

## 0.1.0

- Five front doors take every ask: `/ua:build-loop`, `/ua:repair-loop`,
  `/ua:scope-loop`, `/ua:test-loop` and `/ua:review-loop`. Each one reads
  what you asked, splits it into pieces and gives each piece to the loop that
  fits. The specific loops no longer have their own `/ua:` commands.
- Every loop now runs on one shared engine, `loop-kit`. A build or fix run
  cannot say it is done until its checks have passed.
- New object loops: build and fix objects, their fields and their records
  through `/ua:build-loop` and `/ua:repair-loop`.
- Data Pipelines can be built, mapped, deployed and checked, with a new data
  builder agent and the `data-pipeline` server.
- Context graphs can have an ontology model: its entities, fields and
  relationships.
- Setup finds a solution by who built it, and tells same-named solutions
  apart, through the new read-only `solution-builder` server.
- A code app can be a mobile (Expo) app. Two code builders can work on one app
  at once, each in its own checkout.
- One builder holds each page for the whole session, so a later fix goes to
  the builder that already knows the page.
- A tenant module that is turned off is named in the refusal, and a check the
  tenant could not finish asks you to try again in a minute.
- Pausing or resuming a deployed automation happens only when you ask.
- Scope runs write their tickets as files for your own tracker.
- Gemini CLI's `/ua:` commands match the new front doors.
- Decks, presentations and demo videos are no longer made here: `content-loop`,
  the three `demo-` loops, `demo-kit` and `demo-video-judge` are removed. An ask
  for one is answered in one line.
- Publish can name the version to release, such as `0.1.0`.
- Installing for Claude Code now names the permission rules and adds them only
  when you type yes. Enter is no. A server you have not allowed yet is always
  asked about, `--yes` still adds them, and with no terminal nothing is added.
- When the safety guard cannot start, or does not answer within 30 seconds,
  Claude Code 2.1.295 or later refuses the call instead of letting it through.
- `SECURITY.md` says what the guard does and does not limit, which coding
  agents run it, and how to run builders in Claude Code's sandbox.
- A file made public now waits for your yes. Uploading an app icon, a splash
  image or a test file makes a link anyone can download, so the plugin asks
  first and names the file, its size and type. A changed file asks again. The
  icon and splash screen ask once for all their files.
- Builder agents can no longer write the files that steer a coding agent in a
  later session, such as `AGENTS.md`, `GEMINI.md`, `.kiro`, `.cursor` or
  `.windsurf`, or a `Makefile`.
- A solution in a workspace builds there. Every tool call from its folder names
  the workspace (`x-ua-project-id`), so a new automation, AI agent, evaluation
  dataset, metric or experiment, context graph, and Test Studio suite or plan
  lands in that workspace instead of Global. These are no longer refused in a
  workspace solution; a connection, a custom connector and an API policy still
  are, because the platform cannot place them yet.
- A new automation is linked to the solution and kept in its workspace again:
  the platform's automation tools now answer `{ success, response }`, and that
  answer was read as nothing created.
- A solution created in a workspace goes through `create_solution`, so it is
  checked for the Headless permission like every other create.
- `/ua:check-plugin` tries the programs and websites the plugin uses, and saves
  and reads back a made-up value in the computer's sign-in store. A missing
  one fails only when the plugin cannot work without it.
- `/ua:check-plugin` names a guard too slow to answer, a sign-in store it
  cannot read, and a missing hook script, each with what to do.
- A refused tool names the permission the platform checks, `NEBULA_MCP_TOOLS`
  ("Nebula" in Settings > Governance > Roles), not the old `AGENT_LLM_TOOLS`,
  and is still recognised as a refusal when the platform says more after it.

## 0.0.14

- A browser needs no npm. Playwright ships with the plugin, so page checks and
  browser tests work where a company blocks the npm registry. When Chrome for
  Testing cannot be downloaded, the Chrome or Edge on the computer is used.
- The safety guard works when the plugin's folder is reached through a link, as it
  is when the home folder is one, and it covers PowerShell on Windows.
- `check-plugin` opens a browser for real, and its proxy advice no longer breaks
  signing in.
- `/ua:check-plugin`: checks that UnifyApps Headless works on this computer and
  finds why it does not. It tests Node, the plugin's files, every MCP server's
  start, the guard, the app's policy, the network, the sign-in, the tenant's
  tools and a read, and on request makes one test object. It lists every problem
  with its fix and who can make it, and saves a report with no private details
  for an agent to read or a person to send. It answers even with no Node.
- An MCP server whose folder is blocked, or whose tenant tools fail to list, no
  longer looks like "cannot connect": it connects, and the `connection_problem`
  tool says why. Each server also records how the app last started it.

## 0.0.13

- Sign-in works behind a company network that inspects HTTPS through a security
  proxy. Such a network re-signs HTTPS with the company's own
  certificate, which Windows trusts but Node's built-in list does not, so every
  tenant call failed with `SELF_SIGNED_CERT_IN_CHAIN` and setup said only that it
  could not reach the tenant. The plugin now trusts the computer's certificates
  beside Node's own before its first tenant call, as `node --use-system-ca` does
  (Node 22.19 or later). A certificate Node still refuses now says what to do:
  on an older Node, update Node to 22.19 or later or set
  `NODE_OPTIONS=--use-system-ca`; when the computer's certificates were added
  and it is still refused, ask IT to add the company's certificate to the
  computer.

## 0.0.12

Maintenance release.

## 0.0.11

- GitHub Copilot: the tenant tools (objects, apps, automations, …) now appear
  after setup. Copilot starts the plugin's MCP servers from its own plugin
  folder and names its session only in `COPILOT_AGENT_SESSION_ID`, which the
  plugin did not read, so the servers could not find the solution setup opened
  and listed no tools, on macOS and Windows alike. The CLI, the MCP bridge and
  the session registry now use Copilot's session id when no Claude or Codex id
  is set. Tools that appear during setup show from the next message on.
- GitHub Copilot: the session-start note tells the model the plugin's folder and
  what the Claude tool names mean there, since Copilot's shell has no
  `CLAUDE_PLUGIN_ROOT`.
- The installer finds Copilot on Windows (`copilot.exe`) and a Copilot that is
  only the app.

## 0.0.10

- Bash is no longer needed to run the plugin, on macOS, Linux or Windows: every
  MCP server and hook starts `node` directly instead of `bash run-node.sh`, the
  Playwright server's launcher is now `scripts/playwright-mcp.mjs`, and the
  hooks that run in Claude Code only or in Gemini CLI only check that in Node
  rather than with a shell `[ -n … ]`. Skills run their scripts as
  `node "<plugin>/…/x.mjs"`. Node 22 is the only requirement. Run the
  permissions command once more (`/ua:setup` names it when it is needed) so
  Claude Code's auto mode allows the `node` spelling.
- The five skill scripts that were bash are Node now, with the same output and
  exit codes: the design-critic loops' `wait-pages`, `capture` and `frames`, and
  `device-pool`, which keeps choosing `LOOPS_NODE` or `config.nodeBin` and still
  never fails a hook. Skills run them as `node "<path>.mjs"`.
- macOS: `npx`, which starts the Playwright server and installs its browser,
  runs the package through zsh instead of `/bin/sh` (bash on macOS), unless
  `npm_config_script_shell` is set.
- Windows: `install.ps1` installs from PowerShell, with a private Node 22 when
  the machine has none, and the installer finds `claude.cmd`-style commands.
  When the installer used its private Node, it writes that Node's full path
  into the installed copy, since no `PATH` names it.
- Kiro: `bash setup.sh --agents kiro` installs UnifyApps Headless into Kiro CLI 3
  and later. The tenant MCP servers, the skills (typed as `/ua-<name>`), the
  builders (`ua-<name>`, each given only its own servers) and the hooks go into
  `~/.kiro`, beside whatever the person keeps there. The builder guard runs on
  Kiro: Kiro does not tell a hook which agent is calling, so the guard holds a
  session to the builder rules from the moment it starts a builder until that
  builder returns. Kiro IDE reads the same skills, builders and servers but not
  the hooks.
- GitHub Copilot: a hook that cannot start Node no longer refuses every tool
  call. Copilot denies a call when a PreToolUse hook fails, so on a machine with
  no `node` on PATH (no Node, or only the private one) a session could not even
  read a file. Each hook now has its own `bash` and `powershell` form for
  Copilot, written from its command by `scripts/release/copilot-hooks.mjs`: it
  finds the private Node first, then `node` on PATH, does nothing when there is
  none, and exits 0 as Claude Code treats a hook, so only what the hook prints
  can refuse a call. A new Windows check runs each form under PowerShell 7 and
  Windows PowerShell 5.1, and `install.ps1` on a machine with no Node.
- Setup: when `node` is not found it uses the private Node, and when there is no
  Node at all it says so and gives the one install command instead of retrying.
  It no longer asks Copilot users to add the MCP servers to
  `~/.copilot/mcp-config.json`: the plugin brings them, and a second copy runs
  each server twice. The folder guide names the Node that wrote it, so a machine
  whose only Node is the private one can run the commands it lists.
- Setup, plan, change, app-config-review and give-feedback pre-approve `node`
  commands instead of `bash` ones, since every command they run is `node` now.

- Security: the auto-mode allow rule for `run-node.sh` now names a plugin
  script. The old rule let the launcher run any arguments, so
  `run-node.sh -e "<code>"` ran without a prompt. Run the permissions command
  once more (`/ua:setup` names it when it is needed): it adds the new rule and
  takes the old one out.
- Security: a builder's Read and Grep can no longer reach the person's saved
  sign-in (the cookie folder and the signed-in browser profile) or SSH and cloud
  keys. Before, only its Bash was kept out.
- Releases: the tests and the Claude Code CLI (now pinned) run in a job that
  never sees the release deploy key; the keyed job only commits, tags and pushes
  the commit that job tested.

- A solution works in one tenant workspace. Setup asks for the workspace once,
  after the tenant: one workspace beside Global is taken without asking, several
  are offered, and Global is the default and what every existing folder reads
  as. Everything the folder builds lands in that workspace, its links open
  `/p/<workspace>/…`, and a write or a link on an item in another workspace — or
  on one that belongs to no workspace — is refused with `WORKSPACE_MISMATCH`
  before anything is sent. A solution in no workspace works on everything,
  because Global is the view without a workspace. Reads are never refused.
- New: `workspace list` and `workspace show`, and `solution create --workspace`.
  `solution context` and `solution open` name the workspace they work in.
- A create that cannot say which workspace its asset belongs to (an AI agent, a
  context graph, a connection, the evaluation and test creates, a connector, an
  API policy) is refused up front in a workspace solution, naming the tool,
  rather than stranding the asset in Global where that folder could never
  change it again.
- Because a tenant write that carries no workspace header moves the item to
  Global, every placement is read back and repaired rather than trusted: the
  solution record after a record write, and an app, object or automation after a
  create or an edit. Each entity goes back to its own workspace, so a Global
  folder's edit never re-homes another workspace's app.
- Rename, no behaviour change: the local folder is a folder, so the platform's
  workspace can keep the word. `scripts/workspace/` is `scripts/folder/`, and
  `WORKSPACE_CONTENT_CONFLICT` and `WORKSPACE_SOLUTION_MISMATCH` are `FOLDER_*`.
- The plugin's hooks now run on Codex. A Codex install writes them as
  `[[hooks.<Event>]]` blocks into Codex's own `config.toml`, between markers, so
  everything else in that file stays as the person left it, and Codex asks once
  to trust them. A plugin cannot carry hooks — `codex features list` reports
  `plugin_hooks` as removed — and a `hooks/hooks.json` in the Codex home or in a
  project is not read: measured on codex-cli 0.170.0, a hook in either file never
  ran. Six events are registered: `PreToolUse` (the builder guard),
  `PostToolUse`, `SessionStart` (the solution sync, the session snapshot and the
  resume recovery line), `PreCompact`, `PermissionRequest` (where Claude Code
  raises `Notification`) and `SubagentStop`, which is how a Codex session learns
  a builder finished, in place of Claude Code's agent notifications.
- `scripts/codex-hooks.mjs`, one entry point for every Codex hook event, and
  `scripts/codex/host-events.mjs`, which translates a Codex payload into the
  shape the plugin's existing hook code reads. Codex sends the same field names
  and takes the same answer envelope as Claude Code, so no hook logic is
  duplicated, and it names a tool to a hook the way Claude Code does: a shell
  call arrives as `Bash` with `tool_input.command`. The adapter still maps
  Codex's own names — `apply_patch` becomes one write per file in the patch,
  because the guard decides per file, and `shell` and `unified_exec` become
  `Bash` — for the calls that arrive under them. It also narrows each answer to
  what Codex accepts for that event: a `PreToolUse` hook there may refuse but
  may not approve, and Codex drops a whole answer that holds something the event
  disallows, the refusal with it.
- A builder agent was not held to its own folder on Codex. The guard recognised
  only the Claude Code spelling of a builder's name (`ua:fde-agent`), while a
  Codex agent is installed as `ua_fde_agent`, because a Codex agent name takes
  neither a colon nor a hyphen. Every builder passed the guard unjailed. Names
  are canonicalised before the guard reads them now: in `denyReason`, in the
  approvals gate, in the design-capture write root, and in the fail-closed branch
  that runs when a payload cannot be parsed at all.

## 0.0.9

Maintenance release.

## 0.0.8

- A required update takes effect within an hour of its release: the release
  check is cached for one hour, not six.
- GitHub Copilot CLI reads its own catalogue and manifest
  (`.github/plugin/marketplace.json`, `.github/plugin/plugin.json`) instead of
  falling back to the Claude Code ones. Each release writes both from the
  Claude files, so they always name the same version and tag.
- Antigravity: `agy plugin install https://github.com/unify-apps/unifyapps-headless/tree/<release>`
  installs a release with its own manifest (`.antigravity-plugin/plugin.json`
  and `mcp_config.json`): every skill, the builders and the tenant servers.
  Each release writes the newest tag into the README command, and the update
  notice names it.
- Builders list their `tools` and `disallowedTools` as YAML lists, which
  Claude Code and Antigravity both read.

## 0.0.7

- OpenCode update: OpenCode keeps the downloaded copy of a GitHub plugin and
  its `plugin update` refreshes only npm packages, so the update command now
  removes the plugin, deletes that copy and adds the newest release. The update
  notice gives the same command.

## 0.0.6

Maintenance release.

## 0.0.5

- Releases: a merge to `main` publishes nothing. A person publishes a version
  from the publish workflow; every agent installs the newest release, never
  work in progress. See RELEASING.md.
- Required updates: a release can require every older copy to update. Until
  it does, the session start says how, and tenant tools refuse every call.
  A newer optional release is mentioned once.
- Betas: published as pre-releases, installed only by naming their tag.
- Codex installs with its own plugin commands
  (`codex plugin marketplace add unify-apps/unifyapps-headless`), with no
  installer script.
- OpenCode installs the newest release with
  `opencode plugin add 'github:unify-apps/unifyapps-headless#semver:*'`.
- The installer script installs the Latest release, not `main`, and no longer
  keeps every version it ever staged.

## 0.0.4

- OpenCode 2: `opencode plugin add github:unify-apps/unifyapps-headless` now
  installs and loads. The plugin uses OpenCode 2's plugin API and gives it what
  it gave OpenCode 1: the tenant MCP servers, the builder agents held to their
  own servers, every skill, the `/ua:` commands, the plugin folder in every
  shell command, and a "Yes" to a delete question approving that delete.
  OpenCode 1 (1.18.29 and later) keeps working from the same package.
- The installer's OpenCode loader works on OpenCode 1 and 2.
- `/ua:` command descriptions in OpenCode and Gemini CLI no longer start with a
  stray quote mark.

## 0.0.3

- Sign-in opens one link, the tenant's sign-in page, which returns to the
  plugin once the person signs in. No 401 page and no second tab. The agent
  shows the link in chat so it can be pasted when no tab opens.

## 0.0.1

First public release.

### What it does

- Builds UnifyApps solutions from chat: objects and records, automations, web
  and mobile app pages, AI agents, Code Builder apps, context graphs, UI tests
  and changesets. Every write is read back from the platform before it is
  called done.
- Twelve builder agents (app, automation, FDE, agent builder, code app, graph,
  test author and reviewers) work in parallel on a plan; `/ua:plan` shows the
  plan for approval first.
- Loops that run a piece of work end to end: build, fix, scope, test and review
  for web apps, mobile apps, automations and AI agents, plus content (decks,
  presentations and narrated videos).
- A delete always waits for the person's answer, in every agent.

### Install

- One installer for every coding agent on the machine: Claude Code, Codex,
  OpenCode, Gemini CLI and GitHub Copilot CLI. It asks which to install for,
  installs Node 22 when it is missing, and never uses `sudo`.
- Each agent's own install command works too, except Codex, which uses the
  installer.
- The installer adds the plugin to agents already installed; it never installs
  an agent. Updates are manual: run the install command again.

### Sign-in and privacy

- Sign-in goes through the person's own browser, with a Chrome window and a
  pasted cookie as fallbacks. `login.mjs <host> --logout` ends the session.
- The plugin talks only to the person's own tenant. It sends no telemetry, reads
  no device or AI-account identifiers, and files no reports on its own:
  `/ua:give-feedback` sends one only when the person runs it.

### License

- MIT (`LICENSE`).
