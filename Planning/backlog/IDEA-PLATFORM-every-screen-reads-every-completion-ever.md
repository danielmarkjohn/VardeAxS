# Two screens load every chore anyone has ever done — measure the slope, do not fix it yet

🟡 **A shape that is fine today, gets slowly worse forever, and has no cliff.** Filed mostly so the
trigger is written down before the numbers make it interesting, and partly to argue that the
obvious optimisation is not worth doing now.

## What it is

`MemberCompletionLog` holds one `CompletionEntry` per chore completed, for the life of the member,
in one document (`Source/Varde/Progression/Standing/CompletionLog.cs`). It is unbounded by
construction — nothing prunes it, nothing archives it, and nothing should: it is the record the
"already done today" rule and the streak are both computed from, and per
[D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) nothing in this app can
decrease.

Two composed queries read **every member's entire history** to render a summary:

| Query | Source | What it loads |
|---|---|---|
| `MemberProfile.Everyone` | `Progression/Profile/Profile.cs:88` | `GetInstances<MemberCompletionLog>()` → every completion by every member, into a dictionary |
| `PayoutQueueEntry` composition | `Rewards/Queue/Queue.cs:66` | the same call, same shape |

Both are correct as written, and both carry a comment explaining that the bulk read is there to
*avoid* a per-member round trip — which is the right instinct. The cost is not the round trips. It
is that the household overview and the parent's payout queue each transfer and deserialize the
complete chore history of the whole family in order to display a level badge, a streak number and a
balance.

Three more readers take one member's full log for a single question:
`Progression/Profile/ForMember` (`Profile.cs:132`), `Routines/CompleteStep` (`CompleteStep.cs:173`,
to ask `HasCompleted`), and `CompleteValidator`, which has it injected on **every tap of a chore
card**. `HasCompleted` is `Completions.Any(…)` over the whole array; `StreakOn` allocates a
`HashSet` of every date the member has ever completed anything on, every time it is called.

`Profile.cs:176` says, in as many words, that `StreakOn` is cheap. It is — today.

## The arithmetic, and why it deflates the alarm

**This is arithmetic, not measurement.** No document has been sized.

The seeded Emily has 42 completions from about seventeen days, so ~2.5/day is what a real child
actually generates. A `CompletionEntry` in Mongo carries two UUIDs, a title string, a date and three
integers, under camelCase field names that are themselves ~100 bytes — call it **~200 bytes per
entry**.

| Horizon | Entries per member | Document | Four-member household |
|---|---|---|---|
| 1 year | ~900 | ~180 KB | ~700 KB per overview render |
| 5 years | ~4,500 | ~900 KB | ~3.6 MB |
| 10 years | ~9,100 | ~1.8 MB | ~7.3 MB |

MongoDB's hard ceiling is 16 mebibytes per document —
<https://www.mongodb.com/docs/manual/reference/limits/>, *"The maximum BSON document size is 16
mebibytes."* At 2.5 completions a day that is reached in roughly **ninety years**. The document
limit is not the constraint and should not be cited as one.

What is real is the per-render cost: by year five, opening the payout queue means moving several
megabytes out of Mongo, through the driver, into objects, to produce four numbers. On a home server
with an old CPU that is a screen that gets perceptibly slower every year, in a way nobody will ever
attribute to a chore completed in 2027.

## Why it earns its place on this deployment — as a measurement, not a fix

Because this deployment is the one where a slow slope actually gets to run its course. There is no
migration to a new system in three years, no data-retention policy, no ops review. The store this
household starts is the store it still has when the seven-year-old is seventeen, and it is
explicitly designed so that nothing is ever removed from it.

And because the fix is genuinely awkward here, which is a reason to know the trigger early rather
than to act early. The idiomatic MongoDB answer is a projection —
<https://www.mongodb.com/docs/manual/reference/operator/projection/slice/> — returning a subset of
the array instead of the whole thing. But this codebase reads read models through Arc's
`IReadModels.GetInstances<T>()` / `GetInstanceById<T>()`, which hand back whole materialized
records; there is no per-field projection in that seam, and
[slice.md invariant 11](../../.ai/rules/slice.md) exists specifically to stop people reaching past
it for an injected `IMongoCollection<T>`. So the real fix is a **model** change — a second, bounded
read model carrying only what the hot readers need (say the last 60 days of dates for the streak,
and today's completions for the rule), keyed the same way, projected alongside — which is exactly
the split that `MemberCompletionLog` already is relative to `MemberStanding`, done once more.

That is a real slice with real specs, and building it now against a 42-entry document would be
optimising a screen nobody has yet opened twice.

## What it touches

`Progression/Standing/CompletionLog.cs`, `Progression/Profile/Profile.cs`, `Rewards/Queue/Queue.cs`,
`Chores/Complete/Complete.cs` (the validator's injected parameter), `Routines/CompleteStep`, and
`scripts/smoke.sh` for the measurement.

**Done when:** the size of the largest `MemberCompletionLog` document and the wall-clock time of
`GET /api/rewards/queue` are *observed and recorded* against a real stack, and a trigger is written
into this record — a document size or a response time past which the split is built.

**Verify by:** against a seeded stack, `db.memberCompletionLogs.aggregate([{$project:{n:{$size:
"$completions"}, bytes:{$bsonSize:"$$ROOT"}}}])` in `mongosh` through the Chronicle container (the
same path `scripts/smoke.sh` already uses to find member ids), plus `curl -w '%{time_total}'` on the
queue and profile endpoints. Record both numbers here with the date. Re-measure when the household
has a year of real history.

**Size by:** no slices *now* — one `mongosh` command, one timing, one line in this file. The split,
if the measurement ever asks for it, is one State View slice plus its projection specs and edits to
five call sites.

## What would make it a bad idea

**Building the bounded read model now.** It is a second projection over the same events, a second
thing that can silently produce an empty collection — which is precisely the failure that let one
chore be completed and paid out repeatedly (`DUPLICATE-COMPLETION-LIVE.md`), on this exact read
model. Adding another projection to the money-adjacent path to save milliseconds nobody has felt is
a bad trade at 42 entries and a good one at 9,000, and only a measurement can say which side of that
the household is on.

**Pruning or archiving completions.** It would work and it is forbidden by the domain: the
completion log is what `Rewards/Queue` composes unsettled work from, what the streak is counted from,
and what makes "she was told she earned 15 kr on that Tuesday" checkable years later. Nothing in this
app can decrease.

**Treating the 16 MiB limit as the deadline.** It is ninety years away. Citing it is how a
performance item acquires false urgency and gets fixed with the wrong shape.
