# The same chore can be completed repeatedly in one day — not reproducible on current code

✅ **Closed 2026-08-06 (second session).** Verified live, not merely gate-green. Kept rather than
deleted, per [`../README.md`](../README.md) rule 5, because three of the claims below were **wrong**
and the reasoning that produced them is worth keeping checkable.

The standing guard is [`scripts/smoke.sh`](../../scripts/smoke.sh), which asserts this behaviour
against a running stack with a signed-in member. **It is proven able to fail** — see below.

## What is true now

On current `main`, against a freshly seeded store, signed in as Emily over HTTP:

```
using "Tømme oppvaskmaskinen" — 10 kr, 25 xp
  PASS  the first completion is accepted
  PASS  the immediate repeat is refused: "That one is already done today"
  PASS  a repeat after the projection has settled is refused too
  PASS  and it is localized: "Den er allerede gjort i dag"
  PASS  she is owed 10 kr more, once and only once (55 → 65)
```

Three posts of the same `choreId`, two of them back to back with no pause. The second and third were
refused. The balance moved by the reward exactly once.

## Three claims in the original record that were wrong

Correcting these matters more than closing the item, because each one sent the next reader somewhere
useless.

1. **"The store it was observed against no longer exists."** It did exist. `docker compose down`
   removes the container but not the `homeapp_chronicle-data` volume, so the whole household survived
   with Emily still at `ac9e092e-5b68-429b-9145-9b064fb6ed62` and the duplicate completions still in
   place. It was inspected before being dropped; the dump is gone with the volume but the numbers
   below came out of it.
2. **"On an Oppdrag that pays out three times."** The chore actually completed four times was
   `676944b6…` "Legge klærne i skittentøyskurven", a **Plikt paying 0 kr**. Every one of the four
   entries carried `rewardAwarded: 0`. **No money was ever double-counted.** The money risk was real
   and unobserved — an Oppdrag would have paid each time — but the record stated the hypothetical as
   an observation, which is how it came to be described as money-affecting without qualification.
3. **"A spec cannot guard this."** Too broad. Emptying the completion log the validator reads turns
   **four** specs red, all in `Chores/Complete/when_completing_a_chore/`
   (`and_the_member_already_did_it_today` and `and_the_same_chore_is_completed_twice_in_one_day`, two
   assertions each). What no spec covers is the *command-side resolution path* — whether the
   framework hands the validator a populated instance — not the rule itself, which is covered twice
   over and provably so.

**What the duplicates did cost, which nobody had noticed:** they inflated Emily's experience from 510
to 550 and carried `levelAtCompletion: 6, 6, 7, 7` — the four free completions **pushed her up a
whole level.** Nothing can decrease ([D3](../Decisions/README.md)), so that was unrecoverable. The
harm was to progression, not to money.

## The leading hypothesis is refuted

The original diagnosis was that `ResolveReadModel` calls Chronicle's compliance `Release<T>()` on the
command path only — guarded by `commandContext.GetSubject() != null` — and returns the released
instance in place of the materialized one, which would explain why the specs passed: they run with no
authenticated subject, so `Release` never runs.

**The reproduction above ran with a signed-in member.** A cookie was minted by `/api/identity/sign-in`
and sent on every post, so `GetSubject()` was non-null and `Release` did run — and the injected
`MemberCompletionLog` still arrived carrying its completions. Whatever emptied that collection, it
was not `Release`.

## What actually happened, as far as it can be established

The store the original observation was made against had been **written by a build whose event shape
had since changed**, and reading it under current code fails *server-side inside Chronicle*:

```
Error when executing service method 'GetAllInstances'.
System.InvalidOperationException: An element of type 'String' cannot be converted to a 'System.Int32'.
   at Cratis.Chronicle.Json.ExpandoObjectConverter.ConvertJsonValueToSchemaType(…)
   at Cratis.Chronicle.Storage.MongoDB.EventConverter.ResolveContent(EventType eventType, JsonObject content)
```

That store held `ChoreDefined.schedule` as the string `"Saturday"`, because it was written while
`ChoreDefined.Schedule` was still the raw `[Flags] Weekdays` enum. Current code declares it as the
`ChoreSchedule` **int concept**, whose schema is `{"type":"integer","format":"int32"}` with **no
`x-enumNames`** — so there is nothing left to map the name `"Saturday"` back through. Every enum on
every event is stored as its *name*, in both the old store and a fresh one; what changed is whether a
name is still mappable.

⚠️ **This is a general hazard and it now has its own record** —
[`EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md). It bears
directly on [`FLAGS-ENUMS-STILL-ON-EVENTS.md`](FLAGS-ENUMS-STILL-ON-EVENTS.md): finishing that fix
for Kitchen and Routines will do to their stored events exactly what the Chores fix already did.

**Not verified, and stated as such:** the precise property whose conversion threw was never
identified. A mechanical comparison of the old store's 125 events against the 48 schemas *registered
in that store* found no unmappable value at all — every enum name was present in its own
`x-enumNames`. The explanation above requires the kernel to resolve content against the **current
client's** schema rather than the one stored alongside it, which fits every observation but was never
instrumented. Nor was it established that this is what emptied `MemberCompletionLog.Completions`
specifically; that connection is inference. The store is now gone, so it cannot be settled without
checking out the older build.

## Why this stayed open through two "fixed" reports

The two earlier fixes were both real and both right — the `MemberStanding`/`MemberCompletionLog` split
([slice.md invariant 8](../../.ai/rules/slice.md)) and the event-driven spec beside its hand-seeded
sibling. Neither was ever contradicted. What was missing was any gate that ran the application, so
"fixed" rested on a green suite three times running, against a defect the suite could not see.

That is the durable lesson, and it is now enforced rather than remembered: `scripts/smoke.sh` exists,
and it was **shown to fail before it was trusted.** With the validator reading a completion log
emptied by hand, the two repeat assertions go red reporting
`isSuccess=true isAuthorized=true isValid=true hasExceptions=false` — the same signature the original
live report captured — while the payout assertions stay green. Reverted by editing the line back,
byte-identical to `HEAD`.

## Blast radius — now checked live rather than read statically

`PayOut` was the one that mattered, because it is the rule guarding money, and it is **verified in
both directions**:

- settling more than is owed is refused (`"That is more than is owed"`)
- settling 1 kr is **accepted**

Both are needed. The refusal alone proves nothing: if the injected `MemberStanding` arrived defaulted
rather than materialized, `MemberStanding` normalises its nullable totals to zero, so `Owed()` would
return 0 and **every** payout would be refused — the rule would look like it was working while
failing closed on every real settlement. Only the accepted payout separates those two worlds, which is
why `smoke.sh` asserts it.

`Claim` and `SetPin` remain **static reading only** and are not covered by the smoke check. Both
inject scalar-only read models, as `PayOut` does, and `PayOut` is now known good on that path.

## ⚠️ Reopened 2026-08-11 — reproducible after a restore, and the closure above is not wrong

**The same chore was completed and paid three times.** Reproduced twice, on two independent restores,
by the agent that ran this project's first-ever backup restore
([`../agent-reports/2026-08-11-the-restore-run-for-the-first-time.md`](../agent-reports/2026-08-11-the-restore-run-for-the-first-time.md)).

**The mechanism is not the one this file closed.** Nothing is corrupted, no rule is wrong, and every
event is present. The app answers **`/health/ready` before its read models have caught up**, and
`Chores/Complete`'s refusal rule reads one that has not. The projection settles by itself; the
identical suite on the identical store passed **28 of 28** before the backup and **0 failures**
~30 seconds after restart. **The window is the whole defect, and readiness does not cover it.**

⚠️ **So the ✅ above stands and is still misleading, which is the useful part.** *"Not reproducible on
current code"* was true of the condition it was tested in — a warm, settled store — and the code has
not changed. What changed is that somebody entered a state nobody had entered before: **the first
thirty seconds of a cold store.** A closure is a claim about a *condition* as much as about a code
path, and this one never said which condition it held in. **Neither does most of this backlog.**

⚠️ And note which instrument said "healthy": `/health/ready` — the same signal
[`DEFECT-PLATFORM-the-seeder-waits-on-the-wrong-signal.md`](DEFECT-PLATFORM-the-seeder-waits-on-the-wrong-signal.md)
is about, and the same **204** that the corpus records as answering happily while the app is
connected to an entirely different project's database. **This is the third distinct defect where
readiness answered `ready` for something it does not measure.** The pattern is not a bug in any one
caller; it is that `ready` is being read as *"the application is correct"* when it means
*"the process is listening."*

⚠️ **The first measurement of this was taken while four other agent stacks were running**, and the
agent re-ran it on a quiet machine with a properly controlled comparison — restoring a *freshly
seeded* store so the board state matched the passing baseline exactly. It reproduced. **Not
contention**, and the discipline of re-running it is why that can be said.

### What this needs, and what it must not become

The fix is a readiness signal that covers projection catch-up, **not** a sleep and **not** a retry in
`Chores/Complete`. ⚠️ A guard added inside the command would put a rule about *infrastructure timing*
into a slice about *a child finishing a job* — and the visible failure mode would move from "paid
three times" to "refused for no reason she can see", which on this product is the worse of the two.

⚠️ **`scripts/smoke.sh` is the standing guard for this behaviour and it passed** — it runs against a
warm stack. A guard that cannot enter the failing condition is not a guard for that condition, which
is this file's original lesson arriving one layer down.
