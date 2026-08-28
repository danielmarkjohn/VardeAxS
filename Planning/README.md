# Planning corpus

This directory holds durable product documentation: decisions, design contracts, and the legacy
backlog records that still explain unresolved behaviour. It does not hold session state.

## What belongs here

| Material | Location |
| --- | --- |
| Product or scope ruling | `Decisions/`, indexed by `Decisions/README.md` |
| Design contract for a module or cross-cutting surface | `design/` |
| Existing unresolved defect or product gap | `BACKLOG.md` and, where the evidence is substantial, `backlog/<id>.md` |

A durable record explains the product or an observable defect. It does not say which agent was
running, where a session stopped, what a future session should do first, or which branch once held
the work.

## What does not belong here

Plans, handovers, continuation prompts, agent reports, research dumps, scratch analysis, gate logs,
and screenshots are local work records. Put them under the repository's ignored `.ai-work/`
directory and delete them when they stop helping the current session. They must never be committed.

A follow-up that must survive a session should become a GitHub issue. The files already under
`backlog/` predate that policy; curate them rather than adding another local planning system.

## Editing discipline

- `BACKLOG.md` is an index. Keep each row to severity, one statement, its blocker, and a link.
- Put measured evidence, reproduction steps, acceptance criteria, and rejected hypotheses in the
  record that owns them, not in the index.
- Write the acceptance condition before implementation and state the verification signal exactly.
- Record a withdrawn claim as withdrawn when the correction remains useful; do not leave it looking
  current.
- Link to the document that owns a rule instead of restating it.
- Check every relative link after moving or removing documentation.

## Layout

```text
Planning/
├── README.md
├── BACKLOG.md
├── backlog/
├── Decisions/
└── design/
```
