# The Cratis upgrade is landed, and it exposed two false test assumptions

**Status:** ✅ fixed 2026-09-06 — all listed Cratis packages are current and the complete gate is green.
**Found:** 2026-08-11, when Chronicle 16.20.0 first turned 37 specs red.

## What shipped

| Family                              |            Before |         Now |
| ----------------------------------- | ----------------: | ----------: |
| Cratis / Arc NuGet                  |            21.0.0 | **22.10.4** |
| Cratis Chronicle NuGet + containers |           16.17.0 | **16.45.0** |
| Cratis Fundamentals / Metrics NuGet | transitive 7.18.2 |  **7.18.3** |
| Cratis Specifications               |             4.0.0 |   **4.1.0** |
| `@cratis/arc`, `.react`, `.vite`    |            21.0.0 | **22.10.4** |
| `@cratis/components`                |             2.5.2 |   **4.1.1** |
| `@cratis/fundamentals`              |            7.17.1 |  **7.18.3** |
| `@cratis/eslint-plugin-arc`         |            21.0.1 | **22.10.4** |

Chronicle 17.0.0 exists on NuGet and Docker but is **unlisted**; 16.45.0 is the latest listed release.
The repository follows listed releases rather than pinning a withdrawn package.

`CentralPackageTransitivePinningEnabled` is now on. This is load-bearing: before it, Debug happened
to resolve Chronicle 16.45.0 through the testing package while Release still shipped
`Cratis.Chronicle`, `.AspNetCore` and `.Connections` 16.39.1 against a 16.45.0 container. The Release
`.deps.json` now proves all three resolve to 16.45.0. `Cratis.Fundamentals` and
`Cratis.Metrics.Roslyn` are pinned to 7.18.3 for the same reason.

Enabling transitive pinning made the dormant central `MongoDB.Driver` 3.5.0 entry active, below Arc's
3.10.0 floor. It was raised to 3.10.0, preserving the version the application already resolved rather
than mixing an unrelated driver upgrade into this change.

## What the 37 red specs actually meant

The old conclusion — _there is no upgrade path_ — was wrong. The failures were stable and real, but
they combined two different test assumptions.

### Five assertions expected documents Chronicle deliberately does not persist

`MemberCompletionLog` and `ChoreCompletionLog` contain only a `[ChildrenFrom]` collection. A member
joining or a chore being defined changes no scalar on those models, and Chronicle does not write an
untouched empty child collection. There is therefore no document until the first completion.

The older harness returned a shell instance anyway. Chronicle 16.45.0 mirrors the kernel and returns
null. The application now models that honestly:

- both models begin with their first `ChoreCompleted`, not their parent's creating event;
- `CompleteValidator` injects `MemberCompletionLog?` and treats absence as an empty history;
- the projection specs assert that no empty log materializes;
- the development seeder no longer waits forever for a completion log before seeding the first
  completion.

The seeder correction was required by a live run: the first upgraded cold start added three members,
waited for Mamma's nonexistent empty completion log, timed out, and never seeded the chores. After the
correction, the seed completed and the real store held two member completion logs and six chore
completion logs after smoke exercised it.

### Thirty-two assertions hit a command-scenario adapter defect

`Cratis.Arc.Chronicle.Testing` materializes events for a command by constructing an uninitialized read
model and passing it as `ReadModelScenario<T>`'s initial state. `MemberStanding` normalizes absent
concept totals through its getters. Chronicle's numeric `[AddFrom]` mapper then receives an
`ExperiencePoints` or `RewardAmount` object where it expects a primitive and throws:

```
System.InvalidCastException: Object must implement IConvertible.
  at System.Convert.ChangeType(...)
  at Cratis.Chronicle.Projections.Engine.PropertyMappers.PerformAdd(...)
```

Arc catches the reflection wrapper, so the command result exposed only _"Exception has been thrown by
the target of an invocation"_. Happy paths appended nothing; rejection specs saw no rule errors.

Production is not on this path. Direct `ReadModelScenario<MemberStanding>` starts from the schema and
all dedicated projection specs pass; the real kernel projected and served the standing during the
live smoke run. `given.CommandScenarioExtensions.WithStandingFromEvents` is the narrow compatibility
seam: it projects the standing through the direct scenario, seeds the same raw events for every other
read model, and pins only that projected standing into the command scenario. The thirteen affected
Claim/PayOut scenarios remain event-driven; no money total is written by hand.

## Frontend migration

The 22.x proxy generator now writes one generated file per type. The old `Household/MemberId.ts`
actually contained `MemberRole`; `Rewards/RewardId.ts` contained `RewardKind` and `SettlementKind`.
They were replaced by type-named files, and 28 handwritten imports moved with them. Preference enums
were split the same way.

Components 4 replaces PrimeReact-backed Components markup with renderer-independent structure. Varde
now imports `@cratis/components/tokens` and `@cratis/components/styles`, omits the package's optional
baked theme, and maps `--cratis-*` directly onto `--home-*`. The one direct PrimeReact 10 island,
`NumberInput`, keeps its own provider and `homePtPreset`. Dropdown change callbacks now receive the
value directly and option objects expose `disabled` by convention.

The new Arc analyzer also identified raw PINs entering Chronicle causation. `Add` and `SetPin` now mark
their `Pin?` properties `[NotAudited]`; only the hashed verifier can reach an event.

One 22.10.4 generator mismatch remains upstream: commands with generated client validators receive an
unused `@ts-expect-error`, which TypeScript reports as TS2578. Generated proxies remain untouched.
`.frontend/compile.mjs` ignores only that exact diagnostic when the reported line is the directive and
the file carries Cratis's generator banner. A TS2322/TS6133 mutation proved handwritten type errors
still fail `yarn compile`; `.ai/rules/frontend.md` carries the standing rule.

## Verification

Measured on the final working tree, not inferred:

- `dotnet build -c Debug -t:Rebuild -v:n` — `CoreCompile`, **0 warnings, 0 errors**
- `dotnet build -c Release -t:Rebuild -v:n` — `CoreCompile`, **0 warnings, 0 errors**
- Release `.deps.json` — Arc 22.10.4, Chronicle 16.45.0, Fundamentals/Metrics 7.18.3
- `dotnet test -c Debug --no-build` — **1936 passed, 0 failed**
- `yarn compile` — passed; the generated-only TS2578 exception rejected handwritten TS2322/TS6133
- `yarn lint` — passed
- `yarn test` — **1449 passed in 244 files**
- `yarn build` — passed
- `scripts/production-reachability.sh` — **25 passed, 0 failed**
- clean 16.45.0 stack: `scripts/smoke.sh` — **28 passed, 0 failed**
- twelve backend/security and six frontend adversarial mutations were killed by their intended
  regressions
- live exact-revision contention: Claim **2/18**, Grant **1/1**, PayOut **1/9**, and five
  promotion-versus-PIN-clear rounds each **one commit/one conflict**
- live cookie assurance — **8/8**; an old tap-only cookie was rejected and expired after PIN setup
  and promotion, while fresh PIN proof and canonical `/me` authority succeeded
- live retained history — **5/5**; a zero-balance, zero-promise stepped-back member's ledger remained
  reachable to a parent
- live stale payout check — the wire carried a real 1 kr partial settlement; its recorded outcome
  and stale notice remained visible; the confirm stayed disabled across an SPA route remount; and a
  forced click left the total at one PayOut request
- `browser-check.mjs` — React mounted for the Norwegian picker, profile, family, payout and household
  administration; authenticated healthy screens recorded no HTTP response at or above 400

The first live attempt is kept in the account because it found the seeder assumption. Its initial
`/health/ready` was 204 before projections settled, exactly as the repository's readiness warning
predicts; a correctness gate must wait for the seeder's Finished signal, not process liveness.

## Still separate

The exact two-shape `[ChildrenFrom<T>]` plus root `[AddFrom<T>]` conflict has still not been run against
a combined read model on a real kernel. Chronicle 16.45.0's harness now re-resolves child keys and the
split production models projected live, but neither observation is the combined-kernel probe.
[`CHILDRENFROM-KERNEL-UNVERIFIED.md`](CHILDRENFROM-KERNEL-UNVERIFIED.md) remains open for that narrower
question.
