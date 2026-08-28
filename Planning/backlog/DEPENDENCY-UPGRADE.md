# Every Cratis upgrade path breaks 37 specs

**Status:** open — the upgrade is blocked, and the pins are deliberately stale.
**Found:** 2026-08-11, attempting the routine dependency bump that
[D6](../Decisions/DECIDED-D6-always-on-the-latest-dependencies.md) calls for.

## What happens

Bumping Cratis to the current releases leaves the build and both compiles perfectly clean and turns
**37 specs red**, in four slices: `Chores/Complete`, `Progression/Standing`, `Rewards/Claim` and
`Rewards/PayOut`.

Two distinct symptoms, and neither says "dependency" anywhere in it:

- **Projection specs get a null `Instance`.** `ReadModelScenario<ChoreCompletionLog>` fed the
  creating event alone materializes nothing, so `_scenario.Instance!.Id` throws a bare
  `NullReferenceException`. Same for `MemberCompletionLog`. Both are the read models that carry a
  `[ChildrenFrom<T>]` collection — see invariant 8 in [`slice.md`](../../.ai/rules/slice.md), which
  is why those two exist as separate read models at all.
- **Command specs get a thrown handler.** `Rewards/Claim` reports
  `Exceptions: Exception has been thrown by the target of an invocation`, so the command fails with
  **no validation errors at all** — the happy paths fail too, not only the rejection specs. The tail
  sequence number comes back `18446744073709551615`, which is `EventSequenceNumber.Unavailable`
  rather than a count.

⚠️ **Read the second symptom carefully before blaming a rule.** Nine of the failures report
*"expected a validation error … actual: no validation errors at all"*, which reads exactly like a
validator that stopped being registered. It is not — the handler is throwing and Arc is reporting the
throw instead of a rule. This is the same shape [`specs.md`](../../.ai/rules/specs.md) records for a
throwing validator, arriving from the opposite direction.

## The bisect

Measured on 2026-08-11 by moving the two pins in `Directory.Packages.props` and running the whole
suite each time. `dotnet test` is the only gate that sees any of this: **both builds stay at 0
warnings and 0 errors on every row below**, and the Release build regenerates the TypeScript proxies
**byte-identically**, so nothing in the generated client changes either.

| Arc | Chronicle | Result |
|---|---|---|
| **21.0.0** | **16.17.0** | **1711 passed, 0 failed** ← the only green combination, and what is pinned |
| 21.0.0 | 16.19.3 | 1019 failed in 364 ms — a load-time mismatch, a different failure entirely |
| 21.0.0 | 16.20.0 | 1019 failed in 373 ms — same |
| 21.0.4 | 16.17.0 | `NU1605` — refuses to restore |
| 21.0.4 | 16.20.0 | **37 failed**, 1674 passed |
| 21.1.0 | 16.20.0 | **37 failed**, 1674 passed |
| 21.6.0 | 16.20.0 | **37 failed**, 1674 passed |
| 21.6.0 | 16.24.1 | **37 failed**, 1674 passed |

**The regression is in Chronicle, not in Arc.** `21.0.4` is a *patch* on the pinned Arc and it fails
identically to `21.6.0` — because every Arc from `21.0.4` upward declares
`Cratis.Chronicle.Testing >= 16.20.0`, and 16.20.0 is where the 37 appear. Arc and Chronicle are
therefore not independently selectable: a bisect that holds Chronicle still measures nothing, because
NuGet refuses the pair outright.

So there is **no upgrade path at all** — not even the patch release. The stale pin is the only green
row on the board.

## What was left alone, and why

The frontend `@cratis/*` packages were reverted with the backend even though they were never
independently tested. `Directory.Packages.props` states the reason at the top of the file: the
Chronicle container tag, the NuGet pin and the generated proxies must move together *"or the client
silently disagrees with the kernel about wire shapes"*. Shipping `@cratis/arc@21.6.0` against a
kernel on `21.0.0` is precisely that disagreement, and its failure mode is silent.

Available but not taken, all reverted:

| Package | Pinned | Available |
|---|---|---|
| Cratis (Arc) | 21.0.0 | 21.6.0 |
| Cratis.Chronicle | 16.17.0 | 16.24.1 |
| `cratis/chronicle` image | `16.17.0-development` | `16.24.1-development` (verified to exist) |
| `@cratis/arc`, `.react`, `.vite` | 21.0.0 | 21.6.0 |
| `@cratis/components` | 2.5.2 | 2.8.0 |
| `@cratis/eslint-plugin-arc` | 21.0.1 | 21.6.0 |

`Cratis.Specifications` (4.0.0) and `@cratis/fundamentals` (7.17.1) are already current.

## What would settle it

The bisect says *which release* and *which read models*; it does not say *what changed*. The next
step is a minimal reproduction outside this repository — one read model with a `[ChildrenFrom<T>]`
collection, one creating event, `ReadModelScenario<T>.Instance` asserted non-null — run against
16.17.0 and 16.20.0. That is small enough to hand upstream, and it also answers the question this
repo actually cares about: whether `[ChildrenFrom<T>]` still projects the way invariant 8 assumes, or
whether the read-model split it prescribes needs revisiting.

⚠️ Note what is **not** established: whether the running application is affected. Every measurement
here is from the spec harness, which substitutes the sink, storage and the event context — exactly
the substitution [`general.md`](../../.ai/rules/general.md) warns is where this project's defects
live. A null `Instance` in `ReadModelScenario` may be a harness change rather than a kernel one, and
the two have very different consequences. `scripts/smoke.sh` against a real 16.24.1 container would
tell them apart, and was not run.
