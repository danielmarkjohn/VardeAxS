# Planning — read this before editing anything in here

This is machinery for AI agents. Almost none of this codebase is hand-written, so the job of a
record here is to let an agent answer in a **single read**: *is this settled, what was decided, why,
and what is in or out of scope* — without cross-referencing three documents that can disagree.

**For an AI reader, contradiction and stale state are the cardinal sins.** They cost a whole session
of wrong or wasted work.

## The five rules

### 1. The index carries the row; the file carries the record

`BACKLOG.md` is an **index**. Per item it holds exactly: **severity · one-line statement · what it is
blocked on · the link.** Everything else — measured evidence, code anchors, rejected hypotheses,
`Done when:` / `Verify by:` — lives in that item's own file under `backlog/`.

⚠️ **Never restate a record in its index.** An index that starts explaining has become the record
again, and the split is undone — that is the failure mode this shape exists to prevent. **A row that
will not fit on a line is the signal to give the item a file, never to grow the row.**

### 2. Land it in the doc that owns it

| What you have | Where it goes |
|---|---|
| Open work — a defect, a gap, a task | `BACKLOG.md` + a `backlog/<id>.md` if the record is heavy |
| A product or scope ruling | `Decisions/` + a row in its README index |
| A design contract for a module | `design/<MODULE>.md` |
| Research worth keeping | `agent-reports/` (see its README) |
| Where a session stopped | `SESSION_HANDOVER.md` |
| Work scoped but not started | `NEXT-WAVE.md` — the brief outlives the agent that was going to do it. Rewritten each time a wave lands, so the name never needs a number in it |
| A durable rule about *how to work* | `.ai/rules/` — **not here** |

⚠️ A rule recorded only in a planning doc drifts and is lost. Durable conventions belong in `.ai/`,
which is what agents actually load.

### 3. A row, or a row plus a file — never a new top-level doc

Small item, nothing worth preserving → **just a row**. Measured evidence, anchors, a reproduction →
**its own file, plus a row.** Adding a new `Planning/*.md` is the last resort.

### 4. Write the acceptance criterion BEFORE the work

Every actionable item carries, in its file:

```markdown
**Done when:** <a falsifiable, observable condition>
**Verify by:** <the exact command, spec path or live step that produces the signal>
**Size by:** <the slices to create or change — never a time estimate>
```

**Deciding "done" after the fact is how a task silently redefines itself to match whatever was
built.** Sizing is in slices because slice counts are falsifiable and calendar guesses are not.

Add `**Evidence:**` only once evidence exists, and state the tier plainly — **gate-verified** (it
builds, specs pass) is not **live-verified** (it was exercised against a running stack). Never let
the two blur.

### 5. A withdrawn claim is recorded as withdrawn, never deleted

When a measurement kills a claim, it stays, under a *Withdrawn* heading, with the reason — so the
retraction is as checkable as the filing was and the next pass does not re-file it. This has already
mattered here: a defect was written up as causing unlimited payouts in production, and testing
traced it to the spec harness instead. **The retraction is worth more than the original claim was.**

## Layout

```
Planning/
├── README.md              this file
├── SESSION_HANDOVER.md    where the last session stopped — read it first
├── BACKLOG.md             the index of open work (rows only)
├── backlog/<id>.md        one file per heavy open item
├── Decisions/             the ADR library — OPEN-* needs you, DECIDED-* is settled
├── design/<MODULE>.md     one design contract per module
└── agent-reports/         preserved research from the agents that built this
```

## Finishing

Sweep what you touched for stale markers, superseded framings and orphaned pointers.
**Residue is a defect, not deferred work.**
