# Bring every dependency to latest — Cratis is the one that is left

> Filed 2026-08-06. Owner directive ([D6](../Decisions/README.md)): *"we always want to be on the
> latest"*, especially Cratis.

**Everything except the six Cratis packages is now on latest.** Landed 2026-08-10, each package moved
and gated one at a time.

> ⚠️ **This record used to say the upgrade was deferred because concurrent build agents would have to
> debug a change they did not make.** That was true when it was written and is not the reason any
> more — the non-Cratis half went in with no contention at all. **The real blocker is that the Cratis
> half cannot be validated without a running stack**, and the correction matters because "wait for
> the agents" reads as a scheduling problem that will solve itself, and this will not.

## What landed

| Package | Old → New | Findings |
|---|---|---|
| `Microsoft.CodeAnalysis.CSharp.CodeStyle` | 4.14.0 → **5.6.0** | 4 × IDE0032 — suppressed, see below |
| `Microsoft.CodeAnalysis.NetAnalyzers` | 9.0.0 → **10.0.302** | none |
| `Meziantou.Analyzer` | 2.0.219 → **3.0.141** | 3 × MA0127 — fixed |
| `Roslynator.Analyzers` | 4.14.0 → 4.16.0 | none |
| `Microsoft.NET.Test.SDK` | 17.14.1 → **18.8.1** | none |
| `NSubstitute` | 5.3.0 → **6.1.0** | none |
| `Microsoft.AspNetCore.OpenApi` | 10.0.0 → 10.0.10 | none |
| `xunit.runner.visualstudio` | 3.1.4 → 3.1.5 | none |
| `StyleCop.Analyzers` | 1.2.0-beta.556 | already newest published |

Four majors against a zero-warning gate produced seven findings, six of them fixed.

**The one suppression is worth reading.** IDE0032 wants `MemberStanding`'s four explicit backing
fields folded into auto properties — which would delete the `get => _x ?? None; init =>`
normalisation. A projection sink writes only the properties an event touched, so a brand-new member
has no totals in their document and an absent property materializes as **null, not zero**; the type's
own `<remarks>` spends a paragraph forbidding exactly this edit. It is in `Varde.csproj`'s `NoWarn`
with the reason beside it, per [`csharp.md`](../../.ai/rules/csharp.md). **No new diagnostic revealed
a defect. That one would have created one.**

## Why Cratis did not land — measured, then reverted by hand

**Chronicle 16.20.0 alone: 420 of 1225 specs fail.** One root cause:

```
TypeLoadException: Method 'Revise' in type 'Cratis.Arc.Chronicle.Testing.Commands.EventLogForScenario'
… does not have an implementation
```

Chronicle 16.20.0 adds `Revise` to `IEventSequence`; Arc 21.0.0's test shim predates it. **Both builds
were green and zero-warning — only the spec run caught it.**

And the two cannot move independently: Arc's Chronicle floor is 21.0.0 → 16.16.0, 21.1.0 → 16.20.0,
21.2.0 → 16.20.0.

**Chronicle 16.20.0 + Arc 21.2.0: 34 of 1225 fail.** Version graph fully consistent, both builds
zero-warning, **zero proxy churn**. The 34 cluster in the "nothing has happened yet" case:

- **31 in Rewards** — all 10 `Rewards/Claim` scenarios and exactly the 2 of 6 `PayOut` scenarios that
  seed a `RewardClaimed`. The command *throws* instead of validating, and the rejection specs report
  `Actual errors:` **empty**.
- **5 in the empty-projection specs** — `for_ChoreCompletionLog/…/and_nobody_has_done_it_yet` and
  `for_MemberCompletionLog/…/and_they_have_done_nothing_yet`, all `NullReferenceException` with
  `_scenario.Instance` itself null.

Those land in the money slices, and `ChoreCompletionLog`'s own comment says it exists because an
absent collection materializing as null "would take the whole rule down … so every card would refuse
every tap". It is now red one level above that.

**The wire format is provably unchanged** — `Cratis.Chronicle.Contracts.dll` is byte-identical between
16.17.0 and 16.20.0, and the upstream protobuf tree SHAs match. So the lockstep comment's stated fear
(client and kernel negotiating different wire shapes) is *not* what bites; this is an assembly-interface
break in the test shim. That makes "the harness changed" the likelier explanation for the 34 — **but
likelier is not the standard for the slices that hold the money.**

## The lockstep is six places, not three

`Directory.Packages.props`, `docker-compose.yml`, `deploy/docker-compose.yml` — and also:

- ⚠️ **`Source/Varde/package.json`** pins `@cratis/arc`, `@cratis/arc.react` and `@cratis/arc.vite` at
  21.0.0, and the npm 21.2.0 build is the same release as the NuGet one. **This coupling is written
  down nowhere.** It happened not to bite in this hop because the proxy shape did not change.
- `deploy/README.md` (lines 24, 330-332) and `README.draft.md:726` each state a version in prose.

Also found: **`Cratis.Chronicle.AspNetCore` is transitive and sits at 16.16.0**, off the
`CratisChronicleVersion` pin. Central transitive pinning is off, so a `PackageVersion` entry would be
inert; moving Arc to 21.1.0+ fixes it as a side effect.

## Two reasons to want this eventually

16.19.3 carries a **security fix that stopped logging connection-string credentials**. And 16.20.0
validates TLS certificates by default — `deploy/` already sets `skipTlsValidation=true`, so probably
covered, but unexercised.

**Done when:** the six Cratis packages are on latest, all six places above agree, and
`dotnet test` is green.

**Verify by:** the spec suite first — both builds were green and zero-warning through every failing
combination, so **the build gate is worthless as a signal here.** Then a live stack: bring Chronicle
up at the matching tag and run `scripts/smoke.sh`, because the 34 failures are in the read-model
materialization path and only a real kernel can say whether the harness or the behaviour changed.

**Size by:** no slices. A `Directory.Packages.props` edit, two compose tags, one `package.json`, and
however many of the 34 turn out to be real.
