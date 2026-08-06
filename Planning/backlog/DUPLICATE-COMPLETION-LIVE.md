# The same chore can be completed repeatedly in one day — confirmed live

🔴 **The money bug is real after all, and it was found by running the app.**

## What happened

First live run, 2026-08-06. Signed in as Emily, took an unlocked chore off her board, and posted
`POST /api/chores/complete` three times with the same `choreId` — twice back to back, then once more
after a five-second pause to rule out projection lag.

**All three returned `isSuccess: true` with an empty `validationResults`.** The
"already done today" rule never fired.

The completion log confirms all three were appended and projected:

```
entries for that chore: 3
  completedOn="2026-08-06T12:00:00.000Z"  id=81626569-…
  completedOn="2026-08-06T12:00:00.000Z"  id=08009bb3-…
  completedOn="2026-08-06T12:00:00.000Z"  id=bda05717-…
```

The chore used was a Plikt, so no money moved. **On an Oppdrag it would have paid out three times.**

## What this rules out

⚠️ **This is not the `[ChildrenFrom]` + `[AddFrom]` defect.** That one was traced to
`Cratis.Chronicle.Testing` and the production kernel was cleared *by code reading* — see
[`CHILDRENFROM-KERNEL-UNVERIFIED.md`](CHILDRENFROM-KERNEL-UNVERIFIED.md). **That reading is now
confirmed correct:** `memberCompletionLogs` in the real MongoDB holds a 42-element `completions`
array, so the children projection genuinely works live. The split was still the right fix.

It is also not projection lag: the third attempt came five seconds later, after the array had
demonstrably grown.

And `HasCompleted`/`StreakOn` are themselves specced and correct — the `for_MemberCompletionLog`
specs build a log by hand and pass.

## So the fault is between the data and the rule

`CompleteValidator` takes `MemberCompletionLog` by DCB injection on the command's event source id.
The two candidates, in order of suspicion:

1. **The injected log is empty.** Arc resolves a read model into a validator by the command's
   resolved event source id; `Complete` implements `ICanProvideEventSourceId` returning the
   `MemberId`. If that resolution yields a default instance rather than the materialized one, the
   collection is empty, `HasCompleted` is always false, and the rule can never fire. This is the
   same *shape* as the original defect — a correct rule that cannot see its data — with a different
   cause.
2. **The date comparison fails.** `CompletedOn` is stored as `"2026-08-06T12:00:00.000Z"`, a
   `DateOnly` widened to midday UTC. If it deserializes back to a different local date than
   `IHouseholdClock.Today()` returns, the equality in `HasCompleted` never matches. The noon offset
   looks deliberately chosen to survive a ±12h shift, which argues against this — but it is cheap to
   rule out.

## Why every spec missed it

The `Complete` command specs pin their read models by hand with
`Given.ForEventSource(id).ReadModel(instance)`, so they measure the command's rule against data the
spec placed there. **They cannot tell you whether the injection that supplies that data in production
works.** The corpus already records this class — *"a spec that hand-seeds its read models cannot tell
you the projection works"* — and this is the second time it has bitten.

The regression spec written for the earlier fix, `and_the_same_chore_is_completed_twice_in_one_day`,
deliberately refuses to seed and drives off real events. It passes. So whatever differs, it differs
between the spec harness's injection and the kernel's.

**Done when:** posting the same chore twice in one day against a running stack returns
`isSuccess: false` the second time, with the "already done today" message.

**Verify by:** the reproduction above — sign in, complete, complete again, and read
`validationResults`. Not by a spec alone; a spec is what missed it.

**Size by:** no new slices. One diagnosis and a fix in `Chores/Complete`, plus whatever the diagnosis
implies about DCB injection everywhere else it is used — `Rewards/PayOut`, `Rewards/Claim` and
`Household/Members/SetPin` all inject a read model into a validator the same way, and if the
mechanism is broken it is broken for all of them.
