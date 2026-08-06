# Session handover

Last updated: **2026-08-06** — first real session. The repo went from a half-broken Cratis template
scaffold to a working event-sourced backend with a design system, specs and localization.

> ⚠️ **Everything in this handover was true at checkpoint time. Several agents were still writing
> when it was authored** — see *§8 What was still in flight*. Re-derive anything you are about to act
> on; do not trust a row here over the code.

---

## 1. The product, in one paragraph

**Varde** — a cairn, the stack of stones marking a mountain route; every walker who passes adds one.
A self-hosted family life operating system, LAN only, one household. The first surface is a
chore/responsibility board the whole family opens daily. It is gamified carefully: experience,
levels, and an **unlock ladder** where levelling reveals better-paying work rather than discounting
work you have outgrown. It is for the parents as much as the children — chores are one module beside
household lists, tasks, meal planning and routines. The app **never moves money**: a completed paid
job becomes a debt in a parent payout queue, settled in person.

The name was chosen this session (see `Planning/design/NAMING.md`). **The rename has NOT been
executed** — everything is still called `Home`/`HomeApp` in code. See §7.

---

## 2. Decisions that are settled — do not re-litigate

Each was ruled by the owner this session after evidence was put in front of them.

| # | Ruling | Why |
|---|---|---|
| D-1 | **Unlock ladder replaces diminishing returns.** A chore always pays exactly what it says; levels gate *availability*. | The RPG decay analogy only works because an RPG gives you dragons. A 7-year-old has no dragon — she cannot level out of easy chores by taking harder ones that do not exist. Decay became a treadmill with no exit and months of pay cuts for getting better. |
| D-2 | **Plikt vs Oppdrag.** A *plikt* (duty) earns experience and never money. An *oppdrag* (job) earns both. Enforced at definition **and** at payment. | Resolves the Norwegian *plikt/oppdrag* argument inside the data model. Sorting test: could we plausibly have paid someone else to do it? Stops the app teaching that belonging to a family is a series of paid transactions. |
| D-3 | **No punishments. No quality scores. No deductions. No leaderboards. Nothing that can decrease.** The app *reports*; a parent acts in person. | Performance-contingent rewards where the child does not always earn maximum is *d* = −0.88, the largest undermining effect in the motivation literature. Response-cost systems are *equally effective* and no better — but only the reward version increases adult approval behaviour, so cost buys zero efficacy while removing the mechanism that makes rewards work. |
| D-4 | **Children sign in by tapping an avatar; parents use a PIN.** | A 4-digit PIN several times a day is real friction at seven, currently defending against a threat that does not exist (no sibling). `IMemberSession` already accommodates it — a policy change, not an architecture change. |
| D-5 | **Localization is required from day one**, nb-NO and en. Norwegian is what the family uses. | Owner directive. |
| D-6 | **Always on the latest dependencies**, Cratis especially. | Owner directive. See `Planning/backlog/DEPENDENCY-UPGRADE.md`. |
| D-7 | **The whole household, not a kids' chore app.** Parents get real organising surfaces. | Owner directive, and the research: gamified chore apps burn out in 2–12 weeks, but list/calendar/mental-load functions are what families still use years later. |

**Two claims deliberately deleted from the product story** (both traced to primary sources and found
false): the "chores at age 3–4 predict adult success" study is a 2002 university extension
newsletter, N=84, no methods section and no statistics — and **there is no Harvard Grant Study on
chores at all**; that traces to a TED talk conflating a 2008 *BMJ* Framingham paper on happiness.

---

## 3. Where the code is

```
Source/Home/                       # namespace Home.*, assembly Home — NOT yet renamed to Varde
├── .frontend/                     # vite host: index.html/index.tsx/App.tsx/index.css/vite.config.ts
├── Components/                    # ~25 own components + CommandForm field wrappers + cn.ts
├── DesignSystem/                  # tokens.css, homePtPreset.ts, HomeComponentsProvider, useTheme
├── Resources/                     # <Module>Messages.resx + .nb-NO.resx, strongly-typed accessors
├── Common/                        # DisplayName, Avatar
├── Household/                     # MemberId, MemberRole, Members/{Add,Listing,Credentials}
├── Identity/                      # Pin, PinHasher, MemberSession, HouseholdClock, IdentityEndpoints
├── Chores/                        # ChoreId, ChoreKind, Weekdays, Define, Retire, Complete, Catalog, Board
├── Progression/                   # Experience, Levelling, UnlockLadder, Standing/, Profile/
├── Rewards/                       # RewardId, RewardKind, Catalog/{Offer,Withdraw}, Claim, Showcase, PayOut, Queue
├── Kitchen/                       # dish registry, tags, meal calendar, balance observations, tag suggester
├── Planning/                      # household lists + adult tasks (NOT gamified — deliberate)
├── Calendar/                      # events, recurrence, day/week/upcoming, agenda, ICS export
├── Routines/                      # if-then chains anchored to daily events
├── Notifications/                 # inbox as a projection, digests, quiet hours, delivery seam
├── Development/                   # dev-only household seeder (dev-only structurally, not by comment)
├── Health/                        # /health/live and /health/ready
└── given/                         # spec helpers: FakeHouseholdClock, FakeMemberSession, CommandScenarioExtensions
```

**Architecture:** Cratis Arc 21 + Chronicle 16.17, .NET 10 / C# 14, MongoDB.
Vertical slices, `Source/Home/<Module>/<Feature>/<Slice>/`, namespace mirrors path exactly.
**No controllers, no aggregates, no reducers** — commands are `[Command]` records with `Handle()`,
queries are static methods on `[ReadModel]` records, Arc generates the HTTP surface and the
TypeScript proxy beside each `.cs`.

### The load-bearing design choices

- **Money and experience are written onto the completion event**, not recomputed at read time. What
  a member earned is a fact about a moment; re-pricing a chore later must not rewrite what Emily was
  told she earned last Tuesday, and a parent must not end up owing a different amount than promised.
- **Level, balance and streak are computed, never stored.** They are exact functions of stored
  totals; storing them creates a second thing that can disagree with the first, and the disagreement
  would be invisible until someone was paid wrong.
- **`MemberCredential` has no query method**, so Arc generates no route and no proxy for it. That is
  the entire mechanism keeping the PIN verifier off the wire. **Adding a query method there would
  silently publish it.**
- **The board is computed, not scheduled.** A chore's `Weekdays` day-mask means "is it due today" is
  a bit test — no occurrence rows, no nightly job, nothing to backfill when a chore is edited.
- **Date-dependent state is never projected.** Overdue/due-today are computed at query time from
  `IHouseholdClock.Today()`, which is injected so specs can pin a date.

---

## 4. Verification state — be precise about this

- `dotnet build HomeApp.slnx -c Debug -t:Rebuild -m:1 /nr:false` → **0 Warning(s), 0 Error(s)**
- `dotnet build HomeApp.slnx -c Release -t:Rebuild -m:1 /nr:false` → **0 Warning(s), 0 Error(s)**
- `dotnet test HomeApp.slnx -c Debug` → **917 specs, 917 passed, 0 failed**

⚠️ **Any single test number from this tree is a snapshot.** Agents were writing throughout; one run
showed two `UnlockLadder` specs red between two green runs, because that file was edited mid-run.
Re-run the gates before trusting a number here — including this one.

⚠️ **Almost nothing has been run live.** `docker compose up -d` has been done and Chronicle and the
Aspire dashboard come up. Beyond that: no `dotnet run`, no browser, no command against the real
kernel, no projection materialized into a real MongoDB, no cookie minted by a running server. The
frontend is installed but has never been compiled or served. See
[`backlog/NEVER-RUN-LIVE.md`](backlog/NEVER-RUN-LIVE.md) — it is still the top row.

### What the specs are actually worth

Several agents mutation-proved their work — planting a defect, observing which spec went red, then
reverting by editing the code back. That is the difference between a suite that passes and a suite
that can fail. Recorded proofs include:

- Reading *planned* meals instead of *made* ones turns a fortnight that never happened into seven
  dinners of meat — the Kitchen balance engine's defining property
- Removing an ownership rule flips `should_not_succeed` to "but it was", which proves the spec
  reaches the rule rather than being denied earlier by authorization — the false green the whole
  `.AsRole` convention exists to prevent
- Reintroducing the `[ChildrenFrom]` + root-level `SetFrom` combination empties the collection
  **silently, with no error at all**

## 5. Two production defects found by the specs

Both were found by writing specs, not by reading code — worth remembering as an argument for specs.

### A — unset int-backed concepts project as `null`
A `MemberStanding` driven only by `MemberJoinedHousehold` leaves `TotalExperience`, `TotalEarned`,
`TotalPaidOut`, `TotalClaimed` **null**, and `.Value` throws. So **every brand-new member NREs** in
`CurrentLevel()`, `Owed()`, `Complete.Provide`, `BoardEntry.ForMember`, `PayoutQueueEntry.Outstanding`
and `RewardShowcase`. `MemberProfile.Compose` was the one safe caller because it already had
`?? ExperiencePoints.None`.

### B — `[ChildrenFrom<T>]` silently adds nothing when the same event also feeds `[AddFrom<T>]`
Isolated with a minimal pair differing in exactly one thing: children-only → 1 child; children +
a root-level `AddFrom` of the same event → **0 children**, root total correct. `identifiedBy` made no
difference, so it is not identity resolution.

> ⚠️ **CORRECTION — the production impact was overstated, and the retraction matters more than the
> original claim.** This was first written up as "`Completions` is permanently empty in production,
> so the same chore can be completed unlimited times a day, paying out each time." That is **not
> supported.** The suppression was traced to `Cratis.Chronicle.Testing`'s
> `ProjectionReadModelProcessor.HandleEventFor`, which resolves one key from the *root* projection
> and reuses it for every child, so the child's key lacks its array indexer and the add is dropped.
> The production kernel's `HandleEvent.Perform` re-resolves per child and, **by code reading**, does
> not share the bug. So this was most likely a *harness* defect: the history was probably fine in
> production, and what was actually broken was the ability of any spec to see it.
> The kernel path remains **unverified against a running kernel** — that check is still owed.

**Resolution (landed):** split into `MemberStanding` (scalar totals) + `MemberCompletionLog` (the
children), with `HasCompleted`/`StreakOn` moving to the log. The split stands on stronger ground than
the original claim: **a money-affecting rule that no spec can reach is not a rule anyone can rely
on.** Split, it is provable.

The conflict was confirmed unavoidable by test, with a negative control — children-only projects one
child; declaration-order swap projects zero; a hand-written fluent `IProjectionFor<T>` also projects
zero; removing the root `.Add` from that same fluent definition restores the child. `[Nested]` is not
an escape (single object, not a collection).

The regression spec `and_the_same_chore_is_completed_twice_in_one_day.cs` deliberately **refuses to
seed a read model** and drives the command off real events, so the rule is only reachable if the
projection genuinely populates history. Re-planting the condition was observed RED on six facts,
including `Expected command to not be successful, but it was`.

> ⚠️ Its pre-existing sibling `and_the_member_already_did_it_today` passed throughout, because the
> command specs pin their read models by hand and so measure the command's rule rather than the data
> feeding it. **The rule was always correct. A spec that hand-seeds its inputs cannot tell you the
> projection works** — that gap is what let this survive.

---

## 6. Traps this session paid for — do not rediscover these

- **`RuleFor(c => c.SomeConcept.Value)` in a validator is rejected by analyzer ARC0013.** A null
  concept throws *out of* the validator instead of producing a validation error — and the concept's
  implicit conversion to its primitive dereferences too, so even `RuleFor(c => c.SomeConcept)` is not
  safe. Use `RuleFor(command => command)` and null-check inside `Must`.
- **`IReadModels.GetInstanceById<T>()` takes a `ReadModelKey`**, not the concept. Pass
  `id.Value.ToString()`.
- **`AddCratisService` is not a Cratis API** — it is Reference's own wrapper. The real call is
  `builder.AddCratis(configureArcOptions, configureArcBuilder, configureChronicleOptions, configureChronicleBuilder)`.
- **`Result<,>` lives in `Cratis.Monads`**; `ValidationResult` in `Cratis.Arc.Validation`.
- **A command with two candidate event-source-id properties needs `ICanProvideEventSourceId`**
  (ARCCHR0002), or Arc picks silently.
- **macOS ships bash 3.2** — no `mapfile`, no `readarray`, no associative arrays in any script here.
- **`rtk` intercepts `grep` and mangles build output.** Use `rtk proxy <cmd>` to see real
  warning/error counts; the filtered output reported `0 warnings` while 42 existed.
- **Concurrent `dotnet build` collides.** Always `-m:1 /nr:false`; retry on MSB3030/MSB4018.
- **Reference's `.gates/` was 825 MB of *Reference's* build logs** copied into this repo — 99% of its size.
- ⚠️ **A bare `[Flags]` enum must never reach an event.** Cratis's `EnumConverter` admits a value only
  if it is a *declared* member, so an undeclared combination writes fine and **throws on read, taking
  the projection with it**. Confirmed across three enums: `Weekdays` (`Tuesday|Thursday` = 10),
  `MainIngredient` (`Beef|Shellfish` = 20), `Occasion` (`Christmas|Birthday` = 72). Only combinations
  that happen to have a name survive. Carry the mask as an int-backed concept, or fix the converter.
- ⚠️ **A spec that hand-seeds its read models cannot tell you the projection works.** That gap let a
  real defect survive here — the rule was correct, the data feeding it was not.
- **A read model's static query method is an HTTP endpoint.** Making it non-public does not keep it
  off the wire; Arc routes by return shape. Pure composition helpers belong in a static class beside
  the domain maths, not on the read model.
- ⚠️ **Two "helpful" fixes that break the entire host, both measured:**
  **(a)** Adding `[ModuleInitializer]` to install a JSON converter into
  `Cratis.Json.Globals.JsonSerializerOptions` — it runs before Cratis's own static initialization,
  which then comes up with an unpopulated service dictionary. **290 specs fail** with
  `KeyNotFoundException: 'Chronicle.ReadModels'`, across modules that have nothing to do with JSON.
  **(b)** Adding a `[Roles]` attribute to a bare static query method that deliberately has none —
  **280 specs fail** with `Unable to resolve service for type 'Cratis.Chronicle.EventStoreName'`.
  `MemberPreferences.Default` and `MemberNotificationPreferences.Unspoken` are both deliberately
  bare. Both of these look like obvious omissions. Neither is.
- **`ISystemExecution` is how a hosted service authorizes a command** — but it only satisfies
  `[Roles]`. `IMemberSession` reads the HTTP context, so a seeder must publish to both seams or its
  commands are rejected as somebody else's.

---

## 7. What has NOT been done

1. **The rename to Varde.** Everything is still `Home`/`HomeApp`: `HomeApp.slnx`, `Source/Home/`,
   `namespace Home.*`, `AssemblyName Home`, `RootNamespace Home`, event store name `"Home"`, cookie
   `.homeapp-member`, `Home.Resources`, `Planning/design/*` references, `README.draft.md`.
   Do this as one mechanical pass **when no agents are running**, and remember the Chronicle event
   store name is persisted data — renaming it orphans existing streams (irrelevant now, since
   nothing has ever run, which makes **now** the cheapest possible moment).
2. **Dependency upgrade** — recorded in full at `Planning/backlog/DEPENDENCY-UPGRADE.md`. Cratis
   21.0.0→21.0.1, Chronicle 16.17.0→**16.19.1**, plus four analyzer *majors* that will surface new
   warnings against a zero-warning gate. Do the Cratis half first; the analyzer half is its own task.
3. **The `.ai/` rule corpus** — dispatched twice, blocked both times by the concurrent-agent limit.
   **Never ran.** This is the highest-value remaining infrastructure item: it is what makes future
   feature work doable agentically. A full prompt for it exists in the session transcript; the
   research it needs is in §9.
4. **The Planning/decision-record system** — only `backlog/` and `design/` exist. No `BACKLOG.md`
   index, no `Decisions/` ADR library, no reachability checker.
5. **Deployment + CI** — `.github/` is empty (both workflows were Reference's and were deleted).
   `Source/Home/Dockerfile` is stale (.NET 9 SDK, `npm install`, pre-restructure paths, and a
   `COPY ../HomeApp.sln` that escapes the build context and cannot work). No `deploy/`.
6. **Frontend feature screens.** The design system exists; no slice has a `.tsx` yet, `App.tsx`
   renders a placeholder, and `yarn install` has never run.
7. **Routines (if-then chains)** — deliberately held for the ASD research, which shapes them heavily.
8. **Meal planning** — dispatched, unknown state at checkpoint.

---

## 8. What was still in flight at checkpoint

Six agents were writing when this was authored. Their work may be complete, partial, or absent.
**Check the tree before assuming.**

| Agent | Owns | Expected artefacts |
|---|---|---|
| Defect fix | `Progression/Standing/` | `MemberCompletionLog`, updated consumers, a duplicate-completion spec |
| i18n | `Resources/`, `Locales/`, `Program.cs`, `Home.csproj` | **Landed** — 6 modules × en/nb-NO resx, `LocalizedMessage`, `HomeRequestLocalization` |
| Kitchen | `Source/Home/Kitchen/`, `Planning/design/KITCHEN.md` | Dish registry, tags, meal plans, balance nudges |
| Household planning | `Source/Home/Planning/`, `Planning/design/HOUSEHOLD.md` | **Partially landed** — lists + adult tasks |
| ASD research | nothing — research only | A report; no files |
| Naming + README | `README.draft.md`, `Planning/design/NAMING.md` | **Landed** |

---

## 9. Research gathered this session — the durable findings

**The full reports are committed at `Planning/agent-reports/`** — 48 of them, indexed in that
folder's `README.md`. Read the index before re-researching anything; most questions this project
will ask over the next month already have a measured answer in there. The summary below is only the
part that should survive without opening a file.

**On Reference's agentic system** (the model being adapted): a `.ai/` corpus is the single source of truth,
fanned out by symlink to `.claude/` and by one-line path-reference files to `.github/instructions/`.
Four-layer authority: `general.md` → scoped rules → skills → agents. A gate runner writes
machine-readable evidence, and **a falsification ledger records which checks have been *observed*
failing** — "a check that has never been observed failing is a claim, not a gate." Reference found sixteen
instruments that returned success for the exact condition they existed to detect, and **none was
found by the instrument itself.**

**On Reference's Planning system**: "the index carries the row, the file carries the record." ADRs as
`OPEN-`/`DECIDED-` filename prefixes so `ls` separates settled from pending while `grep <id>` still
resolves. `Done when:` / `Verify by:` written **before** implementation — "deciding done after the
fact is how a task silently redefines itself to match whatever was built." **Reference is ~12,500 lines of
markdown; Varde should import the mechanisms, not the volume** — Reference's own warning is that importing
the cure before you have the disease is the fastest way to abandon the practice.

**On the product**: the five failure modes that kill this category, in order — the *return* cost (not
the engagement cost), novelty burning out in 2–12 weeks regardless of mechanic depth, **the parent
being the bottleneck and burning out first**, trust collapsing on money, and infrastructure dying
under the family. Norwegian ukelønn norms: ~30 kr/week at ages 6–8 (the pre-rework model paid 210).
**BankID is 12+**, but **Vipps works under 15** and receiving works even with sending disabled — so a
manual-confirmation payout rail is both the only legal option for a private individual and the right
design. Deferred but recommended: **Seasons** (a ~12-week arc resetting the level but never money or
badges) and **if-then routine anchoring**, the best-evidenced mechanic available for a 7-year-old
(*g* = 0.31, stronger in younger children) that almost no competitor ships.

---

## 10. Kickoff for the next session

Read in this order: this file → `Planning/design/NAMING.md` → `Planning/design/UX.md` →
`Planning/backlog/DEPENDENCY-UPGRADE.md` → `Source/Home/Chores/Define/Define.cs` and
`Source/Home/Chores/Board/Board.cs` as the canonical slice patterns.

Then, in order:

1. **Re-run the three gates** (Debug build, Release build, `dotnet test`) and record real numbers.
   Fix whatever the concurrent agents left broken. Do not trust §4.
2. **Verify defect B's fix landed** and that a duplicate-completion spec has been *observed* going
   red. It is the money-affecting one.
3. **Dependency upgrade** — Cratis first, analyzer majors as a separate pass.
4. **Rename to Varde**, as one mechanical commit with no agents running.
5. **Build the `.ai/` corpus** — everything after this gets cheaper once it exists.
6. **Deployment**: docker-compose + Caddy on the home server, `tls internal` or Tailscale, GHCR
   images built by CI, two workflows only. A full recommendation is in the session transcript.
7. **Frontend**: `yarn install`, then the first real screens — member picker, child board, parent
   payout queue — and **the first live verification this project has ever had.**
