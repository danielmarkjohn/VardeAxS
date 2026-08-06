# Agent report `af8fdb93d5885ecc8`

> Extracted at wrap-up.
> **Task opened with:** Diagnose and fix a **money-affecting defect confirmed against a running stack** at /Volumes/sourcecode/repos/woksin/HomeApp.

## Read this first
`Planning/backlog/DUPLICATE-COMPLETION-LIVE.md` — the f…

---

The stack was torn down mid-investigation (`homeapp-chronicle-1` removed, the app on :5000 stopped, and `/tmp/varde-live` itself deleted) — so this stops at diagnosis. No fix was written. Report below.

---

# Duplicate chore completion — diagnosis report

## 1. Which candidate it was

**Candidate 1: the DCB-injected `MemberCompletionLog` in `CompleteValidator` does not carry the member's completions.**

**Candidate 2 (date comparison) is definitively ruled out by live observation** — this is the most useful negative result here, and it cost one HTTP call. Do not re-investigate it.

The refutation is a *differential* observation rather than instrumentation, and it is stronger than the logging plan would have been because it compares two code paths against the same data at the same instant:

- `Chores/Board/Board.cs` computes each card's `isDone` by calling **the identical predicate** — `MemberCompletionLog.HasCompleted(choreId, clock.Today())` — with the identical `IHouseholdClock` and the identical stored `DateOnly`. The only difference is where the log came from: `Board` gets it with `readModels.GetInstanceById<MemberCompletionLog>(memberId)`.
- The board reported `isDone: true`. The validator, moments later, let the completion through.

Same method, same clock, same document, same second. Therefore `"2026-08-06T12:00:00.000Z"` → `DateOnly` deserialization and the equality against `Today()` **both work correctly**. The fault is entirely in *what the validator is handed*.

## 2. Live evidence (verbatim — this store no longer exists, so this is the only record)

Emily = `ac9e092e-5b68-429b-9145-9b064fb6ed62` (re-derived from `db.members`, matched the briefing).

**Mongo — the log is genuinely populated (42 entries), with three for one chore today:**

```
keys: _id,__initialized,__lastHandledEventSequenceNumber,__subject,completions
completions length: 42
  { '$eventSourceId': '81626569-…', choreId: UUID('676944b6-441f-4c84-aae8-b67e4ce161c4'),
    title: 'Legge klærne i skittentøyskurven', completedOn: ISODate('2026-08-06T12:00:00.000Z'),
    experienceAwarded: 10, rewardAwarded: 0, levelAtCompletion: 6 }
  { '$eventSourceId': '08009bb3-…', choreId: UUID('676944b6-…'), … levelAtCompletion: 6 }
  { '$eventSourceId': 'bda05717-…', choreId: UUID('676944b6-…'), … levelAtCompletion: 7 }
```

**`GET /api/chores/board/for-member` — the query path sees them:**

```
41127367-1a24-446d-a24b-d66c82cb0bbf False Dekke bordet
cb045780-c966-445a-b8dc-543b6e9cd936 False Tømme oppvaskmaskinen
ed9a68e5-0e58-4a32-ab23-36c8fc0a03d1 True  Pusse tenner
934c95a6-77ff-409b-8735-f03a187f6f48 True  Rydde rommet
676944b6-441f-4c84-aae8-b67e4ce161c4 True  Legge klærne i skittentøyskurven
40375293-b24a-4177-bd3b-0d3565929c12 False Vaske bilen
b1a3882a-2ef5-4541-8d41-039f14252eff False Helgevask av badet
```

**`POST /api/chores/complete` for that same `676944b6-…` — the validator does not:**

```json
{"correlationId":"1e35e305-4413-4370-a4e6-e6862dce8e5f","isSuccess":true,
 "isAuthorized":true,"isValid":true,"hasExceptions":false,
 "validationResults":[],"exceptionMessages":[],"exceptionStackTrace":"",
 "authorizationFailureReason":""}
```

That is the **fourth** accepted completion of one chore in one day. Note `hasExceptions: false` and `isValid: true` — the validator ran, did not throw, and found nothing wrong.

**No temporary logging was ever added.** The above settled candidate 1 vs 2 without it, and the stack was gone before I could instrument for the finer question of *why* the injected log is empty.

## 3. Mechanism — how far I got (code reading, Cratis Arc 21.0.0, decompiled with `ilspycmd`)

This is the part worth preserving, because the next session should not have to re-derive it.

The resolution chain for a read model injected into a `CommandValidator<T>`:

```
CommandPipeline.Execute
  → commandFilters.OnExecution(commandContext)
    → FluentValidationFilter.OnExecution
      → modelGraphValidator.Validate(new ModelGraphValidationRequest(context.Command, context.ServiceProvider))
        → ModelGraphValidator.TryGetValidator(request.ServiceProvider, …)
          → DiscoverableValidators.TryGet(modelType, serviceProvider, out validator)
            → Construct(serviceProvider, validatorType)
              → ParameterDependencyResolver.Resolve → serviceProvider.GetService(typeof(MemberCompletionLog))
                → (scoped factory registered by AddReadModelsForCommand)
                  → ChronicleReadModelForCommandResolver.Resolve
                    → ReadModelServiceCollectionExtensions.ResolveReadModel
```

Two hypotheses I was able to **eliminate** by reading:

- **Not "the validator resolves from the root provider."** `FluentValidationFilter` passes `context.ServiceProvider`, and `CommandPipeline.Execute` puts the real command scope there. `ModelGraphValidator` only falls back to the root `Internals.ServiceProvider` when that is null, which it is not. The validator genuinely is built from the command scope.
- **Not "the read model is unregistered."** `AddReadModels` registers only types drawn from `ClientArtifacts.Projections` / `.ModelBoundProjections` / `.Reducers`, and its own doc says it "deliberately does not register read models by `[ReadModel]` alone" — so this was worth checking. But an unregistered non-nullable parameter throws `CannotResolveValidatorDependency`, and `hasExceptions` was `false`. So it *is* registered and *does* resolve to a non-null instance. Likewise, a `null` `Completions` would have thrown `NullReferenceException` out of `HasCompleted` and `ValidatorInvoker` would have surfaced the command as **invalid**; it did not. So `Completions` is a **non-null, empty** enumerable.

**The leading hypothesis, unverified — `Release`.** `ResolveReadModel` does something `Board` does not:

```csharp
EventSourceId eventSourceId = commandContext.GetEventSourceId();
if (eventSourceId == EventSourceId.Unspecified) throw new UnableToResolveReadModelFromCommandContext(readModelType);
object result = readModels.GetInstanceById(readModelType, (ReadModelKey)eventSourceId, null).GetAwaiter().GetResult();
if (commandContext.GetSubject() != null && result != null)
    return ReleaseReadModel(readModels, readModelType, result);   // ← only on the command path
return result;
```

`ReleaseReadModel` reflects onto `IReadModels.Release<T>()` — Chronicle's compliance/PII release — and returns **the released instance in place of the materialized one**. `Board` never calls it. And the resolver's own XML doc warns that the command-side instance crosses a different serialization boundary entirely:

> *"an instance resolved this way is deserialized from a JSON payload with `System.Text.Json`, so it never meets the MongoDB driver. No convention pack, class-map customization, element rename or custom `IBsonSerializer` applies to it, even where the same customization is visibly at work on the query side."*

This fits **every** observation: no exception, `Id` binds fine, `Completions` arrives empty, the rule silently never fires, the board is unaffected, and **the specs are unaffected because they run without an authenticated subject, so `GetSubject()` is null and `Release` never runs.** That last point would explain the whole "specs pass while production is broken" shape.

Corroborating asymmetry: `MemberStanding` injected into `Complete.Provide(…)` **demonstrably works live** — the three appended events carry `levelAtCompletion: 6, 6, 7`, a value that can only come from a materialized standing that grew between calls. `MemberStanding` is all scalars; `MemberCompletionLog` is the only injected read model in the codebase with a `[ChildrenFrom]` child collection. So this is **not** "read model injection into validators is broken wholesale" — it is specifically the **child collection** arriving empty on the command-side path.

Note what that implies: this partially re-opens the `[ChildrenFrom]` question, but on a **different axis** than `CHILDRENFROM-KERNEL-UNVERIFIED.md` covered. The projection is fine (42 entries in Mongo prove it). The suspect is the command-side **deserialization / `Release` round-trip** of the child array.

**The single cheapest next experiment:** log `completionLog.Completions.Count()` and `completionLog.Id` inside `CompleteValidator`, then compare against the same two values from a `readModels.GetInstanceById<MemberCompletionLog>` call made in `Provide` on the same request. If `Id` matches and the count differs, `Release`/JSON is confirmed and the framework-level cause is nailed.

## 4. Blast radius — `Rewards/PayOut`, `Rewards/Claim`, `Household/Members/SetPin`

**I could not check these live** — the stack was removed before I got to them. What follows is static reading only, and it should be re-verified.

All three inject **scalar-only** read models. None injects one with a child collection:

| Slice | Injected read model | Shape |
|---|---|---|
| `PayOutValidator` | `MemberStanding standing` | four scalar totals |
| `ClaimValidator` | `MemberStanding standing` (+ reads `RewardOffering` via `IReadModels`, deliberately) | scalars |
| `SetPinValidator` | `Member member` | scalars |

Under the leading hypothesis, **all three are probably fine**, because the failure is confined to the child collection.

**But there is an important asymmetry worth stating plainly, because it changes how you'd notice.** If the injected instance were instead a wholesale default, `PayOut` would **fail closed, not open**. `MemberStanding` normalises its nullable totals to `RewardAmount.Nothing` (the long `remarks` in `Standing.cs` explains why), so `Owed()` on a default instance returns **0**, and the rule `command.Amount?.Value <= standing.Owed().Value` becomes `Amount <= 0` — which, against the preceding `Amount > 0` rule, rejects **every** payout. Nobody has reported that. That is real evidence the injected instance is *not* a default, which is what pushed me toward "scalars bind, collection does not."

`ClaimValidator` deserves a specific note: it already reads `RewardOffering` through `IReadModels` rather than by injection, with an inline comment explaining that the offering is keyed on the reward while the command's stream is the member's. **That is exactly the fallback pattern the briefing names as proven**, already in the codebase, already working live. It is the template for the `Complete` fix.

## 5. State I am leaving behind

- **No source changes anywhere.** `git status --short` in the worktree was clean at my last check, and I never edited a file in either tree. **There is no temporary logging to remove — I added none.**
- **`/tmp/varde-live` no longer exists.** It was deleted during the wrap-up, not by me. Nothing of mine was lost with it.
- **The Docker stack is down and the dev store is gone.** `homeapp-chronicle-1` has been removed (only `ref-*` containers remain, all exited). The 42-entry completion log and the four duplicate completions **cannot be re-inspected** — section 2 above is the only surviving record. A fresh `docker compose up -d` will reseed, and **Emily's id will change**.
- **Disposable scratchpad artifacts:** `…/scratchpad/cmdpipeline.cs` (decompiled `CommandPipeline`), `/tmp/board.json`, `/tmp/c.txt` (cookie jar). Nothing depends on them.
- **No build or spec run.** I never reached the fix, so I have no build/spec numbers. The 978-total / 11-failing baseline is untouched by me.
- **`Planning/backlog/DUPLICATE-COMPLETION-LIVE.md` is NOT updated** and **`.ai/rules/slice.md` is NOT updated.** Both still need the finding written into them; the backlog item should stay open, with candidate 2 struck out.
- **No guard was landed**, and on the honest reading the briefing asked for: a spec cannot catch this. If `Release` is the mechanism, the trigger is an authenticated subject on the command context, which the spec harness never sets — so any spec written against the harness will keep passing. The guard has to be a **live smoke check against a running stack with a signed-in member**: complete a chore twice, assert the second returns `isSuccess: false`. That is a CI/scripted-HTTP shape, not an xUnit shape.
