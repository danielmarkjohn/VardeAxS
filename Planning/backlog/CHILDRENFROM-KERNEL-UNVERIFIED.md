# The combined ChildrenFrom + AddFrom shape is still unverified against a real kernel

🟡 **Open, narrowed 2026-09-06.** The current harness no longer has the child-key bug, and Varde's
split child projections are now verified live. The exact combined shape still has not been executed
against the kernel.

## What the old harness did

A read model carrying a `[ChildrenFrom<TEvent>]` collection and a root-level `[AddFrom<TEvent>]` fed
by the same event projected zero children while the root total changed. The original matrix was:

| shape                                                     | children | root total |
| --------------------------------------------------------- | -------: | ---------: |
| `[ChildrenFrom]` only                                     |    **1** |          — |
| `[ChildrenFrom]` before `[AddFrom]`                       |    **0** |         35 |
| hand-written fluent projection, root `.Add` + `.Children` |    **0** |         35 |
| same, root `.Add` removed                                 |    **1** |          — |

`[Nested]` was not an escape; it maps one nullable object rather than a collection.

The fault was traced to `Cratis.Chronicle.Testing.ProjectionReadModelProcessor.HandleEventFor`. It
resolved one key from the root projection and reused it for every child, so the child key lacked the
array indexer and the add was dropped.

## What changed in Chronicle 16.45.0

The installed processor now resolves each child projection's own key before recursing, matching the
production pipeline's shape. It also holds state per root key and returns no instance when an event
produced no sink changes. That second correction exposed Varde's false expectation that a child-only
read model receives an empty shell document from its parent's creating event.

Varde now models the kernel semantics directly:

- `MemberCompletionLog` and `ChoreCompletionLog` begin with the first `ChoreCompleted`;
- a member join or chore definition materializes no empty log;
- callers treat a missing log as empty history;
- the development seeder waits for `MemberStanding`, not a completion log that cannot exist yet.

This was executed on a clean `cratis/chronicle:16.45.0-development` stack. A fresh post-upgrade run
again passed `scripts/smoke.sh` 28/28, including canonical same-member repeat refusal. That verifies
the application's split projections, not the combined root-`AddFrom`/`ChildrenFrom` shape. In the
original live check, the seed completed and Mongo held
`memberCompletionLogs=2` plus `choreCompletionLogs=6`. The child-only production projections are
therefore verified; the old claim that completion history might always be empty in production is
refuted.

## What remains unverified

The current application deliberately splits totals and children across read models, so the live run
did not register a model carrying both operations for the same event. The old two-shape question is
therefore still open in its narrowest form:

**Does one real 16.45.0 kernel projection containing both root `[AddFrom<ChoreCompleted>]` and
`[ChildrenFrom<ChoreCompleted>]` materialize one child as well as the total?**

**Done when:** a temporary two-shape projection is registered against a disposable real Chronicle
and MongoDB, the same event is appended to each shape, and the materialized documents are read from
Mongo directly. Record one child or zero, then remove the probe.

If it produces zero, file the kernel defect upstream. If it produces one, close this record; the
harness and kernel then agree and the split remains a design choice with better consumer boundaries,
not a compatibility workaround.
