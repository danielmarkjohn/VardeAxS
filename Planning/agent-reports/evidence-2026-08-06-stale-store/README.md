# The store the duplicate-completion defect was observed against

**Primary evidence. This store no longer exists and cannot be recreated** — it was dropped with
`docker compose down -v` on 2026-08-07 after being read. These three dumps are the only surviving
copy, which is why they are checked in rather than left in a scratch directory.

Context: [`../../backlog/DUPLICATE-COMPLETION-LIVE.md`](../../backlog/DUPLICATE-COMPLETION-LIVE.md)
and [`../af8fdb93d5885ecc8.md`](../af8fdb93d5885ecc8.md).

## What these files are

| File | Contents |
|---|---|
| `read-models.txt` | The three members, their completion logs and their standings, from the `Home` read-model database |
| `event-schemas.txt` | All 48 event schemas **as registered in that store**, one per line, tab-separated `eventType<TAB>schema` |
| `event-log.txt` | All 125 events, `sequence<TAB>type<TAB>eventSourceId<TAB>content` |

## Why they were worth keeping

The store was seeded at 14:54 on 2026-08-06 by the build of the day and read the next day by
`58600d4`. It holds the **four duplicate completions** the original defect report described:

```
LOG ac9e092e-5b68-429b-9145-9b064fb6ed62 completions=43
   chore 676944b6… "Legge klærne i skittentøyskurven"  completedOn 2026-08-06  ×4
   rewardAwarded: 0, 0, 0, 0        levelAtCompletion: 6, 6, 7, 7
```

Reading it corrected three claims that had been carried forward as fact — see the backlog record. The
two that these dumps are the *evidence* for:

- **The chore was a Plikt paying 0 kr**, not "an Oppdrag that pays out three times". Every one of the
  four entries carries `rewardAwarded: 0`. No money was ever double-counted.
- **The duplicates cost progression, not money.** Emily's standing reads `totalExperience: 550`
  against the 510 the seeder predicted, and `levelAtCompletion` climbs 6 → 6 → 7 → 7, so the four
  free completions pushed her up a level. D3 makes that unrecoverable.

## What they were used to rule out, and what stayed unexplained

A mechanical comparison of every event's content against the schema registered beside it in the same
store found **no unmappable value at all** — every enum name is present in its own `x-enumNames`. So
the `String → Int32` failure that this store threw under the newer build is **not** explained by an
undeclared flags combination, which was the leading guess and is the trap
[`../../../.ai/rules/slice.md`](../../../.ai/rules/slice.md) already documents.

The explanation that fits — that the kernel resolves stored content against the **current client's**
schema rather than the one stored alongside it, so `"Saturday"` became unmappable once
`ChoreDefined.Schedule` stopped being an enum — **was never instrumented**. It is inference. Anyone
wanting to settle it can rerun the comparison against these files, but doing it properly needs the
pre-rename build checked out, and the store itself is gone.

The one thing these dumps prove beyond argument is the shape of the inconsistency: **every enum on
every event is stored as its name**, in this store and in a fresh one alike, while every schema
declares `"type": "integer"`. That is the fact
[`../../backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](../../backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md)
is built on.
