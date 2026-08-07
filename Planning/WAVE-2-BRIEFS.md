# Wave 2 — work that was briefed and not started

Four tasks were scoped in detail on 2026-08-07 and their agents were stopped before any of them wrote
code. **All three worktrees were still in their reading phase; nothing was salvageable and they were
removed.** What survives is the scoping, which is the expensive part — this file exists so next
session starts from it rather than re-deriving it.

Each of these needs the same preamble any agent here gets: the traps in
[`SESSION_HANDOVER.md`](SESSION_HANDOVER.md) §6, the invariants in
[`../.ai/rules/slice.md`](../.ai/rules/slice.md), and **`isolation: "worktree"` for anything that
builds** — concurrent `dotnet build` in one tree corrupts shared `obj/`+`bin/`.

---

## 1. The two money/D3 defects

⚠️ Both were found by **reading code and neither has been reproduced.** Establish each is real before
fixing it — write the spec, watch it fail against the unfixed code, *then* fix. That order is the
proof.

### An open chore is done once and paid twice

`Chores/Board/Board.cs` puts every chore with `AssignedTo == MemberId.NotSet` on **every** member's
board, and `CompleteValidator` is injected the **caller's own** `MemberCompletionLog`, resolved by the
command's event source id — so it structurally cannot see that anybody else already did that chore
today. Five of the nine seeded chores are unassigned, including the 10 kr daily Oppdrag. The seed only
avoids the collision through scheduling.

**Intended behaviour:** a chore assigned to nobody in particular is the household's, and is done once
a day by whoever gets to it. One table gets laid once. An assigned chore keeps today's exactly-once
rule per member.

⚠️ **The architectural constraint that decides the implementation:** a read model parameter — on a
validator constructor, on `Provide()` or on `Handle()` — is resolved by the command's event source id,
**that key and no other**. There is no per-parameter key selection in Arc. So another member's log
cannot be injected; it must be read across members explicitly through `IReadModels`.
**`Rewards/Claim/Claim.cs` is the proven template** — `MustAsync` with a per-command memo, and an
inline comment explaining why.

Also decide deliberately, and say so in the code: `Board.cs` computes `isDone` from the caller's log
too, so a child will tap a card that is going to be refused unless the board is changed as well.

Open question the research flagged: the flag has to be **explicit**, not inferred from
`AssignedTo == NotSet`, because "Rydde rommet" open to anyone would mean one tidy room discharges
everybody. That leaves a migration question — what do the five existing unassigned seed chores become?

### The savings bar runs backwards — this is D14

`Rewards/Showcase/Showcase.cs:182` computes
`Math.Clamp((double)spendable.Value / reward.Price.Value, 0, 1)` where
`spendable = standing?.Owed() ?? RewardAmount.Nothing` and `Owed() = earned − paidOut − claimed`. So a
child's LEGO bar **shrinks when a parent hands her cash**.

**D14 rules that the bar measures total ever earned and never goes backwards.** `StillNeeded` already
exists and keeps answering "can I buy it today" from the spendable balance — that must not change.
Rejected: dropping the progress-bar metaphor (a child still watches a number fall), and ring-fencing
savings into their own pot (a second balance over one pot of money, which `domain.md` forbids by name).

`.ai/rules/csharp.md` says a derived number is computed, never stored — prefer computing from what
`MemberStanding` already holds over adding a field. Check whether any `.tsx` renders `ProgressTowards`
and update the caller if the meaning changed.

---

## 2. Spec the Rewards module

The largest specification hole in the tree, per
[`agent-reports/research-spec-false-greens.md`](agent-reports/research-spec-false-greens.md):
`Rewards/Claim` (6 validator rules), `Rewards/Catalog/Offer` (5 rules + a uniqueness constraint),
`RewardOffering` and `Rewards/Queue`'s payout arithmetic all have **zero specs**. All three existing
`PayOut` specs hand-seed the balance they test.

**Three mutation proofs were specified, and they are the point of the exercise:**

1. Delete `[AddFrom<RewardClaimed>]` from `Progression/Standing/Standing.cs:96`. Today the whole suite
   stays green while `Owed()` over-reports by every treat already bought — the app would tell a child
   she can afford things she cannot.
2. Invert or remove "must have enough saved" in `ClaimValidator`.
3. One against the payout arithmetic.

Copy `Chores/Complete/when_completing_a_chore/and_the_same_chore_is_completed_twice_in_one_day.cs` —
the audit traced it through the harness and found it is **the only spec in the suite whose seeding
proves anything**, because it drives from `Events(...)` so the real projection runs.

**Add specs only; change no production code.** A production defect found on the way gets written up,
not fixed.

### The separate, higher-leverage half

**All 60 rejection specs use blanket `ShouldHaveValidationErrors()`.** That also passes when a
*different* rule fires, and when the validator **throws** — which is precisely the ARC0013
null-dereference trap `slice.md` spends fourteen lines warning about. Six slices carry the awkward
`RuleFor(command => command)` form to avoid that trap and **none has a spec covering the null
payload**. The harness ships `ShouldHaveValidationErrorFor(message)` and
`ShouldHaveValidationErrorBecauseOf(reason)` and nothing uses either. Mechanical, and the audit rates
it the highest-leverage item in the suite.

---

## 3. The five frontends — pre-flight first

[`agent-reports/research-frontend-briefs.md`](agent-reports/research-frontend-briefs.md) §9.1
prescribes **one integrator commit** touching every shared file exactly once, after which five agents'
diffs do not overlap at all. That pre-flight was started and abandoned; redo it from scratch.

Per **D13**: a `HouseShell` at `/house/*` mirroring the existing `AppShell`, with
`/house/{today,calendar,meals,lists,routines,inbox}`, plus four new parent-only segments on
`/parent/*`. Do **not** extend `appShellState.resolveAccess` — it hardcodes "must be a parent"; write
an independent `resolveHouseAccess` so the shared file stays untouched.

The pre-flight owns: `HouseShell.tsx` + its pure state module + specs, the route tables, both locale
aggregators and the per-module locale files **in both languages**, `Icon.tsx` additions, three new
shared primitives (`Chip`, `TickRow`, `Toggle`), and twelve two-line stub pages placed **inside their
owning module folders**. Acceptance criterion: each of the five downstream agents then owns only
`Source/Varde/<Module>/**` plus its two locale files.

If only one screen ever gets built, the briefs rank **`RoutineTodayPage`** first — zero dependencies,
aimed at the seven-year-old, and its design doc says the remaining work is "a rendering job rather
than a design one".

⚠️ Two generator defects the briefs found, both verified from both sides and neither a frontend
problem to work around: `Kitchen/Usually/ForOccasion` **drops its enum parameter** so the module's
headline feature cannot be called from the browser, and private C# statics are emitted as query
proxies with `roles: []`.

---

## 4. The ops work that was finished

For the record, so it is not redone: the rename leftovers **were** completed in `1503553` — the Mongo
database name, the ICS UID domain (`varde.local`, changed while it is still free because
`MapCalendarFeedEndpoints` is not called from `Program.cs`), the container image, the deploy env vars
and paths, the Caddyfile, and the product-name strings in the browser tab, manifest and launch
profile.

**What that agent did not reach: booting the renamed app.** The runtime verification of the new event
store name, the new database name and `smoke.sh` against them was never run.
