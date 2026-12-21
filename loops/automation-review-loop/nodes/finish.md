# finish

## Job

This piece's own part of the finish: its lines for the closing summary. The front door finishes the run from them.

## Do

1. Read this piece's proofs in `R/<piece>/proofs/`, and `calledFrom` on its entry in `R/scope.json` when the front
   door added it for an app.
2. Write `R/<piece>/summary.md` with these lines and nothing else before them (a review's summary is this shape,
   not [piece lines](../../../loop-kit/nodes/front-door/piece-lines.md)' first line and lists), each from a proof,
   none from memory:

   ```text
   Automation review of <name> (<id>)<, called from <app>: <its pages>>
   Verdict: <BLOCK | REVIEW | PASS-WITH-NOTES | PASS> · <n> critical · <n> high · <n> medium · <n> low
   Get Score: <score> · scripts alone said <the read proof's verdict> · <n> automations it calls were read
   Not verified: <n> lines (in the report)      (or: none)
   Report: <path of RUN/report.md>
   Next: /ua:repair-loop <name> with the report, for its critical and high findings.
   ```

   A piece whose read was skipped writes two lines instead: `Automation review of <name or id>` and
   `Not reviewed: <the skipped proof's why>`.

   Then `## For the PRD` and `## For the ticket`, each `nothing`: a review changes no PRD and writes back to no
   ticket.
3. Write the proof `R/<piece>/proofs/finish.json`.

## Done when

```json
{ "summary": "<full path of R/<piece>/summary.md>", "report": "<full path of RUN/report.md>" }
```

`report` is null when the read was skipped or the run stopped before the report.

## If it fails

- A step's proof is missing because the run stopped: say that line as `not run (the run stopped)`, never as done.

## Know this

- The front door says these lines once, in the closing summary: do not say them here too.
- The `Next:` line is left out when the verdict is PASS or PASS-WITH-NOTES.

## Do not

- Do not write a line from memory, or leave out a `## For` heading.
- Do not start a fix: the person asks for it after the summary.
