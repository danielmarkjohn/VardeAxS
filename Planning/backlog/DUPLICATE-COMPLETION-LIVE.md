# The same chore can be completed repeatedly in one day — confirmed live

🔴 **Open. Diagnosed, not fixed.** Money-affecting: on an Oppdrag this pays out every time.

Full investigation: [`../agent-reports/af8fdb93d5885ecc8.md`](../agent-reports/af8fdb93d5885ecc8.md).
⚠️ **The store it was observed against no longer exists** — the stack was torn down during wrap-up,
so the evidence quoted here and in that report is the only surviving record. A fresh
`docker compose up -d` reseeds and **Emily's id changes.**

## What happened

First live run, 2026-08-06. Signed in as Emily, took an unlocked chore off her board, posted
`POST /api/chores/complete` four times with the same `choreId` — twice back to back, once after a
five-second pause, once more during diagnosis. **Every one returned `isSuccess: true` with an empty
`validationResults`.** The "already done today" rule never fired.

```json
{"correlationId":"1e35e305-…","isSuccess":true,"isAuthorized":true,"isValid":true,
 "hasExceptions":false,"validationResults":[],"exceptionMessages":[]}
```

`hasExceptions: false` and `isValid: true` — the validator ran, did not throw, and found nothing
wrong. The completion log in the real MongoDB held **42 entries, three of them for that chore on
that date.**

## Diagnosis

### Ruled out — do not re-investigate

- **The date comparison.** Settled by a *differential* observation, which is stronger than
  instrumentation: `Chores/Board/Board.cs` calls **the identical predicate**
  (`MemberCompletionLog.HasCompleted(choreId, clock.Today())`) with the identical clock against the
  identical stored `DateOnly`, and reported `isDone: true` for that chore — while the validator, in
  the same second, let the completion through. Same method, same data, same instant. So the
  `"…T12:00:00.000Z"` → `DateOnly` deserialization and the equality both work.
- **The `[ChildrenFrom]`+`[AddFrom]` projection defect.** 42 entries in Mongo prove the projection
  works in the kernel. That earlier fix was right.
- **Projection lag.** The array had demonstrably grown before later attempts.
- **A wholesale-default injected instance.** An unregistered non-nullable parameter throws
  `CannotResolveValidatorDependency`, and a null `Completions` would throw out of `HasCompleted` —
  neither happened. So `Completions` is **non-null and empty**.

### The fault

**The DCB-injected `MemberCompletionLog` in `CompleteValidator` arrives with an empty `Completions`.**

### Leading hypothesis — `Release`, unverified

`ResolveReadModel` does something the query path does not:

```csharp
if (commandContext.GetSubject() != null && result != null)
    return ReleaseReadModel(readModels, readModelType, result);   // ← command path only
return result;
```

`ReleaseReadModel` reflects onto Chronicle's compliance/PII `Release<T>()` and **returns the released
instance in place of the materialized one**. `Board` never calls it. The resolver's own XML doc adds
that a command-side instance *"is deserialized from a JSON payload with `System.Text.Json`, so it
never meets the MongoDB driver"* — a different serialization boundary entirely.

This fits every observation: no exception, `Id` binds, `Completions` empty, the board unaffected —
**and the specs unaffected, because they run without an authenticated subject, so `GetSubject()` is
null and `Release` never runs.** That last point explains the whole "specs pass while production is
broken" shape.

Corroborating: `MemberStanding` injected into `Complete.Provide` **demonstrably works live** — the
appended events carry `levelAtCompletion: 6, 6, 7`, which can only come from a materialized standing
that grew between calls. `MemberStanding` is all scalars; `MemberCompletionLog` is the only injected
read model in the codebase carrying a `[ChildrenFrom]` child collection.

So this is **not** "validator read-model injection is broken wholesale" — it is specifically the
**child collection** arriving empty on the command-side path.

### The cheapest next experiment

Log `completionLog.Completions.Count()` and `completionLog.Id` inside `CompleteValidator`, and
compare against a `readModels.GetInstanceById<MemberCompletionLog>` call made in `Provide` on the
same request. **If `Id` matches and the count differs, `Release`/JSON is confirmed.**

## Blast radius — static reading only, re-verify live

`PayOutValidator`, `ClaimValidator` and `SetPinValidator` all inject **scalar-only** read models
(`MemberStanding`, `Member`). Under the leading hypothesis all three are fine.

⚠️ Worth knowing how you *would* notice: if the injected instance were a wholesale default,
`PayOut` **fails closed, not open** — `MemberStanding` normalises its nullable totals to zero, so
`Owed()` returns 0 and every payout is rejected. Nobody has seen that, which is itself evidence the
instance is not a default.

## The fix, when someone takes it

`ClaimValidator` **already uses the fallback** — it reads `RewardOffering` through `IReadModels`
rather than by injection, with an inline comment explaining why. That pattern is in the codebase,
working live, and is the template. `Complete.Provide` already takes `IReadModels` and already reads
`ChoreDefinition` by id successfully.

**Done when:** posting the same chore twice in one day against a running stack returns
`isSuccess: false` the second time, with the "already done today" message.

**Verify by:** the reproduction above. ⚠️ **Not by a spec.** If `Release` is the mechanism, the
trigger is an authenticated subject on the command context, which the spec harness never sets — so
any spec written against the harness will keep passing. The guard has to be a **live smoke check
against a running stack with a signed-in member**: complete a chore twice, assert the second is
refused. That is a scripted-HTTP shape, not an xUnit shape, and it is the first thing this project
needs that the existing gates cannot express.

**Size by:** no new slices. One fix in `Chores/Complete`, plus the live smoke check.
