# Agent reports, 2026-08-10

The files an agent writes are half its output. What follows is the other half — the reasoning, the
measurements, the corrections and the honest "I did not check this" sections, which otherwise live
only in a transcript that is thrown away.

Ordered by when each agent reported. Every claim below is that agent's, framed as they framed it;
where the orchestrator confirmed or contradicted something afterwards, it says so.

---

## The four ADRs — D13, D14, D15, D16

**Corrected the source material, which had already misdirected an implementation.** The first-boot
record named `Development/HouseholdSeeder.ActAs` as "the piece to reuse". That is the wrong helper:
`ActAs` impersonates a member who **already exists**, which is exactly what an empty store does not
have. The mechanism is `systemExecution.AsSystem(nameof(MemberRole.Administrator))` at
`HouseholdSeeder.cs:250`, under a comment calling itself *"the bootstrap problem in miniature"*. The
record is corrected in place; the implementing agent was redirected mid-flight.

Same shape of imprecision in the emptiness check: "runs only when `Listing.AllMembers` is empty" —
but `AllMembers` is an **observable** query returning `ISubject<…>`, the wrong thing to await once at
startup. The seeder's real check is `(await readModels.GetInstances<Member>()).Any()`.

**Three of the four ADRs are `not verified` and say so with a named mutation instead of a spec path.**
`Rewards/Showcase/` had **no spec directory at all** when D14 was written — `Claim`, `Offer`,
`Withdraw` and `Showcase` were all unspecced. `Household/Bootstrap/` did not exist. And no spec
asserts the *absence* of a concept, which is D15's and D3's shared problem. Only D13 has real
enforcement today, in `for_appShellState/when_deciding_who_may_open_a_parent_screen.ts`.

**D15 is deliberately narrower than the ruling as relayed.** The owner ruled out Web Push, VAPID,
service workers and a subscription store. The ruling said nothing about `NotificationDispatcher`,
`LogNotificationChannel`, `NotificationReactor` or `HouseholdQuietHours`, so the agent did not extend
it: the dispatcher and log channel are demoted to an explicitly-labelled diagnostic, and quiet hours
is marked as needing its own decision, because retiring `QuietHoursSet` is an event-shape change —
cheap now, a migration later. **If the whole delivery layer was meant to go, D15's Scope needs one
edit.** D15 also does not touch the installable PWA; installability is not push.

The Web Push footprint turned out **much smaller than the handover implied**: no service worker, no
VAPID configuration, no subscription store anywhere. One stub channel, one `AddSingleton`, one design
doc section.

**Verified by enumeration rather than by name-grep:** 47 `[EventType]` records, none of which retires
a member. So "a fake family seeded into a real store cannot be undone" is accurate.

**Not checked:** `UX.md` §3's screen inventory, most of `research-frontend-briefs.md`, ~40 other
agent reports, and whether `Locales/` already carries `nav` keys for D13's four new parent segments.
D13's assumption that a root-level `for_houseShellState/` is collected by the Vite config was
inferred from `for_appShellState/` sitting at the same level, not verified. The D13–D15 dates are
inferred from the handover.

---

## Backlog curation — 50 records

**Nine reclassified from idea to defect**, each against code rather than against the report: `Add.cs:25`
is Administrator-only; `Board.cs:118` matches `AssignedTo == memberId || == MemberId.NotSet` while
`Complete.cs:127` keys only on the caller's log; `Chores/` has no edit slice and `Define.cs:39-40`
returns a fresh `ChoreId`; `HouseholdClock.cs:42/46` catches `TimeZoneNotFoundException` and falls to
UTC **with no log**, and `Household:TimeZone` had zero hits in `deploy/`; no `SetRole` or
`MemberRoleChanged` exists anywhere, while `MemberRole`'s own summary claims a constraint that does
not exist.

The rule applied: a design brief describing something unbuilt is an **idea**; a named artifact in the
shipped repo asserting a behaviour the code lacks is a **defect**.

**One duplicate pair merged** — the two quiet-day records are the same mechanic, same commands, same
events, same read model. The weaker one is kept and cross-referenced rather than deleted, because two
arguments survive only in it. Several near-misses were ruled **distinct** on inspection: the
read-aloud pair, ambient board vs wall tablet, replay vs restore, first-boot vs empty-ladder,
role-change vs member-departure, graduate vs edit a chore, dropped-tap vs offline shopping list.

**A claim checked and found wrong:** `IDEA-PLATFORM-the-lan-is-not-a-secure-context` says the manifest
names the app "Home" and is 452 bytes. It is 454 bytes and says `"name": "Varde"` — the rename
overtook the record. The rest of that record still holds.

**A design document contradicts a settled decision.** `UX.md` §4.1 specifies per-member XP bars and
outstanding counts on the shared kitchen kiosk. That ranks household members against each other on a
wall, which **D3** forbids. This is a design contract disagreeing with an ADR and needs an owner
ruling, not an agent's.

Two more corpus contradictions: `Levelling.cs`'s `<remarks>` still predict the decay curve **D1**
deleted, and `Decisions/README.md` indexes **D11** as enforced by `for_MemberPreferences/`, which
overstates it — nine of twelve preference dimensions have no reader at all.

**Verification, both directions:** 59 files, 59 indexed, 0 missing, 0 ghost references; 589 relative
links checked, 0 broken outside `agent-reports/`.

**Not checked:** no build, no test, no mutation. Five of the fifty records were read in full by the
curator; the other 45 by subagents against a fixed schema, with 11 of their code claims spot-checked.
Every "the design doc says X" is taken on report rather than confirmed at source.

---

## D14 — the savings bar

**The defect reproduced before it was fixed**, which is the whole point of the exercise. Emily earns
40 kr towards a 100 kr set: bar at `0.40`. Her mother hands her 25 kr: bar at `0.15`.

```
should_leave_the_bar_exactly_where_it_was
  Expected: 0.40000000000000002   Actual: 0.14999999999999999
should_never_let_the_bar_fall
  The saving bar fell when a parent handed over cash. Nothing a child watches may decrease.
```

**No new field and no event-shape change.** `MemberStanding.TotalEarned` already *was* the number —
fed only by `[AddFrom<ChoreCompleted>]`, it subtracts nothing. The composition now reads both totals:
`spendable` for affordability, `everEarned` for the bar. `StillNeeded` is untouched, because the two
answer different questions.

**A second mutation closed a hole the brief only suspected.** Deleting `[AddFrom<RewardClaimed>]` from
`Standing.cs` used to leave the entire suite green while `Owed()` over-reported by every treat already
bought — the app telling a child she can afford what she cannot. It now fails **seven** specs.

**This agent found the `.globalconfig` collision** that made the zero-warning gate meaningless inside a
nested worktree — 13,010 phantom warnings. Independently reproduced by the orchestrator and now
recorded in [`.ai/rules/general.md`](../../.ai/rules/general.md).

**Not verified:** nothing was run against a real app by this agent. The Norwegian
`«{percent} % på vei»` has had **no native-speaker review** and is the agent's own wording. Cash-out
entries (`Price == 0`) still have no spec. A member with `ShowLevels` off is not covered, since every
reward in these specs unlocks at `Level.Start`. The rendered percentage rounding is unspecced.

---

## D16 — the first-boot bootstrap

**Reached `AsSystem` independently, and for a better reason than the one it was given:** `Add` reads
no `IMemberSession` at all. It names no member in its payload, so there is no ownership rule, so there
is nothing a session could answer. `ActAs`'s second seam — a synthetic `HttpContext` — would have put
a fake request on `IHttpContextAccessor` in a production process for no benefit.

**The brief pointed at the wrong race, and the real one is worse.** Chronicle sets `IsConnected` to
`true` **before** its connected handlers run, and `RegisterAll` is one of them, so polling
`IsConnected` returns while registration is still in flight. `RegistrationOutcome`'s own remarks say
*"Do not reach for `IsConnected` instead of this."*

Why that matters more than a slow start: **an unregistered projection answers *empty*, it does not
throw.** A bootstrap in that window would see an empty listing on a **populated** household and add a
second administrator — unrecoverable, because no event retires a member. The implementation waits on
`IEventStore.Registration` and then asks specifically whether the `Member` artifact registered, rather
than whether registration succeeded overall, so an unrelated broken read model cannot lock the front
door.

⚠️ **`Source/Varde/Development/HouseholdSeeder.cs:171` still has the original `IsConnected` poll.**
Outside that agent's remit; it needs its own backlog record.

**Not verified — stated plainly by the agent:** nothing has run in a container, so **the two `.env`
values have never been shown to arrive through compose interpolation.** Whether the
`aspnet:10.0-noble` image carries tzdata is unknown, and the time-zone fallback is silent. The
`Member` projection itself is substituted in these specs because `GetInstances<T>` has no in-process
harness.

---

## The frontend pre-flight

**A trap nobody had written down: `strings` is a Proxy, and arrays do not survive it.** A locale array
type-checks in some shapes, and the Proxy then wraps every non-string node in another Proxy over `{}`
— so the array arrives with no `length` and no `map`, renders nothing, and reads like a data problem.
Months became named keys; hours became a template plus a label. The reason is written into both
locale trees.

**A Norwegian collision the reconnaissance could not have seen:** `parent.nav.chores` is already
`'Oppgaver'`, so `planning.nav.tasks` and `parent.nav.tasks` became `'Gjøremål'`. Two pills reading
"Oppgaver" about two different things would be unreadable.

**A `git` corollary that cost a broken commit:** `git commit -- <paths>` commits the working-tree
state of **tracked** paths and silently ignores untracked ones, so a commit adding three new
components landed with only the edits to existing files and did not build. Left standing with the
reason in the following commit's message rather than rewritten. Now in
[`.ai/rules/general.md`](../../.ai/rules/general.md).

**The acceptance-criterion walk — the real deliverable.** Shared files a module agent would still be
forced to touch, in order of collision risk:

1. **`Components/Icon.tsx`** — the worst one. Any icon beyond the 37 present means editing the same
   union *and* the same `Record`. Two agents wanting a ninth icon collide head-on.
2. **`Components/index.ts` + a new primitive** — `react.md` forbids the one-off-in-the-slice escape
   hatch, so this is a shared edit by design.
3. **`HouseShell.tsx` / `AppShell.tsx` / `houseShellState.ts`** — any route or pill beyond the twelve.
4. **`Locales/{en,no}/common.ts`** — any new shared word.
5. **`Locales/{en,no}/parent.ts`** — four modules have a parent-side pill label living there.

**And one contract that is not a file edit until it is broken:** `HouseShell.labelFor` reads
`calendar.nav.{today,calendar}`, `kitchen.nav.meals`, `planning.nav.lists`, `routines.nav.routines`
and `notifications.nav.inbox`. A module agent **renaming or removing its own `nav` key** breaks
`HouseShell.tsx`. `tsc` catches it; the fix is in a file they do not own. *Add freely, never rename.*

**Reconnaissance corrections:** D13 specifies `HouseScreenRequirement` as `'member' | 'parent'`, not a
single value — its own header names a mutation that is impossible otherwise. `ParentNavItem`'s closed
unions are at `:40`/`:42`, not `:38`/`:40`.

**Two design notes for the owner:** `tasks` and `chores` now share the `list` icon in the same parent
pill row, which on an icon-first surface is a real ambiguity — followed the table rather than
deviating. And `MemberRole.none` is deliberately let *through* the house shell, diverging from
`resolveAccess`, because an unset enum is not a role and the only question there is whether somebody
is signed in.

**Not verified:** `/house/*` has never been rendered — no browser, no layout check, no dark-mode
check. `InboxBadge` has never executed; `CountForMember.use` is exercised by no spec, so the hide
rule and the `role='status'` announcement are type-checked only.

---

# Second batch — the build agents

## The shared-chore double payment

**Reproduced, and worse than the record said.** Against unfixed code a second member completing a
chore a sibling had already done that day was **accepted and credited 15 kr**, with the harness
reporting `Actual errors:` — empty. Nothing refused it at all. The record had described it as "paid
twice"; it was not even refused.

**The prescribed implementation did not survive contact, and the reason is the most valuable thing in
this report.** The brief said to use `MustAsync` reading every `MemberCompletionLog` through
`IReadModels`. That was built first and **cannot be specified**:

```
Cratis.Chronicle.Testing.GrainNotAvailableInTestScenario: Grain 'IReadModel' with the string key
'Varde.Progression.Standing.MemberCompletionLog#testing' is not available in test scenarios
```

**And Arc catches a throwing validator and refuses the command with a generic message.** So
`ShouldNotBeSuccessful()` *and* `ShouldHaveValidationErrors()` were both green against a rule that
never ran. `ShouldHaveValidationErrorFor` is the only reason it was caught. **No validator anywhere
in the tree uses `GetInstances` — only query methods do.**

On the constraint question the record left open: composite keys **are** expressible —
`IUniqueConstraintBuilder.On<T>(params Expression<Func<T,object>>[])`. The blocker is the *condition*:
`IConstraintBuilder` has no predicate and `ChoreCompleted` carries no notion of shared work, so an
unconditional `(ChoreId, CompletedOn)` constraint would also refuse two children making their own
beds. The validator read therefore stands, **with a real and unmeasured race window**, written into
the code rather than glossed.

Detail the record got wrong: **six** seed chores are unassigned, not five. Five are marked shared;
**`Sortere sokker` stays unshared on purpose** — open to anyone, but everybody has their own socks.
That contrast is the case proving the flag cannot be inferred, and it is what `smoke.sh`'s control
section uses.

## Specifying Rewards

**A finding since settled by the browser.** `MemberPreferences.ForMember` never reaches its
`?? Default(...)` fallback in the harness: `GetInstanceById<MemberPreferences>` returns a **non-null,
all-zero** instance for a member whose stream carries events the model does not subscribe to, so
`ShowLevels` arrives `false` and `UnlockLadder.IsUnlocked` returns true unconditionally. The agent
could not tell whether it reached production and said so. **It does not** — the live board renders
*"Vaske bilen · Opens near the top · 3 levels to go"*, so the ladder gates correctly against a real
Mongo. It is a spec-harness artefact, and it still makes any command spec relying on `ForMember`'s
defaults prove nothing.

Other measurements worth keeping:

- **`RewardsMessages.Claim_RewardMustExist` is unreachable.** Validation rejects before `Provide`
  runs, so its branch and both translations can never be shown. Dead text in two resx files.
- **A `ReadModelScenario<T>` blends events across event sources.** Seeding two members through one
  scenario put one child's 10 kr on top of the other's 90. One scenario per member.
- **`CommandScenario.Given…Events(…)` seeds read models without advancing the sequence tail.** After
  a command appending one event the tail is `0` however many events were seeded — worth knowing
  before someone "fixes" a tail assertion.
- **v21's `ShouldHaveValidationErrors()` now throws** when the rejection was caused only by
  `DependencyUnavailable`, so half the ARC0013 trap is closed at package level. The half that
  remains — passing when a *different* rule fires — is the half the precise form fixes.

## Converting the sixty blanket assertions

**None of the sixty failed when made precise.** Every one was already green for the reason it
claimed, and every one already set a caller role. The suite was in better shape than the audit
implied; that is recorded as plainly as a defect would have been.

The yield came from the **nine new null-payload specs**, where eight of nine authored-message
assertions failed on first run — see
[`../backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md`](../backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md).

Deliberately **not** extended to the remaining eight slices carrying `RuleFor(command => command)`,
because the mutation showed such specs do not protect the form. `Calendar/Schedule` was skipped for a
different reason: its `EndsAt` is genuinely optional, so omitting it is valid input.

## The five module surfaces

**Calendar** found the trap that matters most: **a *value* import from the `Components` barrel breaks
any specced state module** — `primereact/dropdown` resolves as a directory import Node rejects under
Vitest, so the spec files fail to *load*. Independently reproduced afterwards: it took the suite from
370 tests in 52 files to **350 in 48**, and the twenty lost specs appear nowhere as failures. Now in
[`../../.ai/rules/react.md`](../../.ai/rules/react.md).

**Routines** found that **both shells already render a `PageShell`**, so copying `BoardPage`'s shape
verbatim nests two — `BoardPage` owns one only because it is mounted directly in `App.tsx`. Four
pages had done it. Fixed. It shows only in the loading branch, and no gate catches it either way.
Routines also declined to build «Ikke i dag» per-step decline, because `NEURODIVERGENCE.md` §3.8
wants one and `ROUTINES.md` has none — a product decision rather than an omission to make silently.
It also flagged that **`no/chores.ts` glosses *plikt* as «skal gjøre»** — ⚠️ **that claim is false**,
and was checked afterwards rather than repeated onward: the gloss already reads «noe alle i huset
gjør» and carries a comment saying that one word is not to be swapped back. §4.8's "highest
value-per-character edit in this entire document" had already been made.

**Kitchen** corrected the workaround this session had been handing out: **`dotnet msbuild
-getItem:EditorConfigFiles` cannot confirm the `.globalconfig` fix**, because the removal runs
`BeforeTargets="CoreCompile"` and `-getItem` is evaluation-only — it still lists both files. It can
detect the problem; only a mutation can confirm the fix. Kitchen proved its own gate by planting an
unused private field and watching **IDE0051** appear. Its honest judgement on `UsuallyPage`:
*shippable, but it ships without the reason the module exists*, since `ForOccasion` is the query
`KITCHEN.md` opens with.

**Planning** found that **`Reopen` cannot be a board affordance** — both board queries filter to
`IsOpen()`, so a closed task vanishes — and built an undo strip instead. A fifth band, `elsewhere`,
turned out unavoidable under `ForHousehold`. And the brief's warning that Planning answers a
Norwegian household in English is **stale**: `PlanningMessages.resx` has landed.

**Notifications** kept the defaults table server-side deliberately, because `ForMember` already
resolves every kind through `WantsToHearAbout` and copying `NOTIFICATIONS.md`'s table into a state
module would freeze a server-side default change out of the settings screen. It also corrected the
briefed hint text, which claimed a disabled kind "stays in the inbox" — `Inbox.cs:115` filters on the
preference, so it does not.

⚠️ **One claim from that agent was wrong and is corrected here:** it reported that frontend spec files
are not type-checked by any gate. They are. A planted `const x: number = 'not a number'` in a `for_*`
spec makes `yarn compile` exit 1, and 0 again once reverted. The tsconfig exclusion keeps specs out
of the bundle, not out of the check — now stated in
[`../../.ai/rules/specs.md`](../../.ai/rules/specs.md).

## What none of them did

**No module agent saw its own work in a browser.** Every layout, tap target, dark-mode contrast and
Norwegian sentence in the five new surfaces is compile-, lint- and spec-verified and **visually
unverified** — except the four `/house/*` screens the orchestrator loaded afterwards. None of the
Norwegian written today has had a native speaker read it.

---

# Third batch — the research wave

## Which query parameter types survive proxy generation

Measured, not inferred: a throwaway 21-parameter query was planted on a read model, built once, and
the generated proxy read off. **Reusable, and not written down anywhere else.**

| C# query parameter | Carried? |
|---|---|
| `int`, `decimal`, `bool`, `string`, `Guid` | ✅ |
| `DateOnly`, `TimeOnly`, `TimeSpan`, `DateTime` | ✅ |
| `ConceptAs<string>`, `ConceptAs<int>`, `EventSourceId<Guid>` concepts | ✅ |
| `int?` and **`Occasion?` — any nullable enum** | ✅ |
| `IEnumerable<string>`, `IEnumerable<DishName>` | ✅ |
| **plain enum, and `[Flags]` enum** | ❌ **silently dropped** |
| `IEnumerable<TEnum>`, `Dictionary<string,int>` | ❌ dropped |

`[Flags]` is a red herring — plain and flags enums drop identically. Root cause:
`ProxyGenerator.ModelBound.QueryExtensions.IsQueryParameter` admits `IsAPrimitiveType() || IsConcept()
|| IsEnumerableOfPrimitiveOrConcept()` and has no enum arm, so a caller's argument is reclassified as
an injected dependency. **The tell that it is a bug: `Occasion?` is carried because
`IsAPrimitiveType`'s `IsNullable()` clause admits every nullable enum by accident.** The runtime
disagrees — `ConvertToUnderlyingType` has a dedicated `Enum.Parse` arm — so the server wanted an
argument the client could not send and answered `MissingArgumentForQuery`, which corrects the record's
assumption that it silently passed `default(Occasion)`.

## What the browser can and cannot send

The most reframing finding of the session. **All 45 generated proxies declare
`requestParameters: []`, all 134 `PropertyDescriptor`s are `isOptional: false`, and
`Command.execute()` validates before it fetches.** Executed: a command with an unset property returns
`messages: ['due is required']` and makes **no request**.

So the backend's `"The value is required."` — a bare `ldstr` in
`Cratis.Arc.Chronicle.Commands.RequiredConceptFilter`, with no `ResourceManager`, no `IStringLocalizer`
and no options hook anywhere in Arc — is unreachable from this app. **54 properties across 27 commands
are caught by that filter and zero are reachable from a browser.**

Also: `CommandForm`/`CommandDialog` derive `isValid` from the same check, so a form with an unset
property shows **no message at all** — just a dead OK button. That is what the three form defects
have in common.

## Drawing by looking

Five rendering passes at 40/56/96/144 px on both canvases, each producing edits that no amount of
reading the SVG would have produced: **the dragon read as a devil** (angry brows, slit pupils), was
fixed, then **read as a pig at 144 px** (round snout) before it read as a dragon. The astronaut's
visor glint read as **a speedometer needle**, then as **a "no entry" slash**. An intermediate fix —
a cream outline on the dog's ears — was itself rejected on the next screenshot for reading as a
bonnet.

Also: **the brief's path was wrong.** `vite.config.ts` sets `publicDir` to `../public`, so the Vite
public root is `Source/Varde/public/`, not `.frontend/public/`. Files where the brief said would
never have been served. Caught by verifying the built output rather than trusting the instruction.

## Testing a live gate without a live stack

The smoke-control agent could not run Docker, so it built a **fake stack** — `mock/bin/curl` and
`mock/bin/docker` on `PATH`, modelling both once-a-day rules, per-member boards, balances and payouts,
with defects behind environment switches, including two traps: a shared chore on both boards, and an
unshared higher-paid chore that is *locked* for one member.

It caught a real bug: `$sharing | has(.choreId)` reads the key off the map rather than the card, and
jq threw. It also proved the new board assertion earns its place — under `MOCK_BOARD_LEAK` **only**
that assertion turns, and no money check notices.

## The upgrade, and why it is not a scheduling problem

Chronicle 16.20.0 alone fails **420 of 1225** specs on one `TypeLoadException`: it adds `Revise` to
`IEventSequence` and Arc 21.0.0's test shim predates it. Moved together with Arc 21.2.0, **34** still
fail, clustered in `Rewards/Claim` and the empty-projection cases. **Both builds were green and
zero-warning through every failing combination** — only the spec run caught any of it, which is worth
remembering the next time a build gate is offered as evidence.

The wire format is provably unchanged (`Cratis.Chronicle.Contracts.dll` byte-identical between the
two), so the lockstep comment's stated fear is not what bites.

One suppression landed, and it is the interesting kind: **IDE0032's own suggested fix would have
reintroduced a documented crash**, folding `MemberStanding`'s explicit backing fields into auto
properties and deleting the null normalisation its `<remarks>` spends a paragraph forbidding.

⚠️ **This agent also reported that IDE0051 cannot fire here**, reading `.editorconfig:228`. The
orchestrator wrote that into `.ai/rules/general.md` and then measured it: **IDE0051 does fire** —
`.globalconfig` outranks that file. A rule about settling enforcement by mutation had itself been
written from a config reading. Corrected.

## The invoice for parallelism

The integrator found the shared-file list was **understated in four places**: the date logic was in
five modules, not four (Notifications had an unlisted copy); `formatDay` meant *day-and-month* in
Kitchen and *weekday-day-month* everywhere else, so lifting them under one name would have silently
changed Kitchen's grid; the unset `Guid` existed in five places under five names; and `role='list'`
was ad hoc in sixteen lists and correct in two.

Its mutation is the proof the lift actually unified anything: removing the `DateOnly.MinValue`
sentinel guard failed **12 tests across 6 files in 5 modules**, including one two modules away from
the spec that names it.

The Inbox badge moved from the escalation token to the interactive accent, on the reasoning that
`tokens.css` gives for that colour — *"the app is talking"* — and because a count of waiting notices
is not `done`, `due`, `overdue` or `locked`, so it cannot escalate by construction.

## What none of the research could do

No agent ran Docker, so: the D16 bootstrap has never run in a container, the Cratis failures cannot
be attributed to harness or behaviour, the deployment runbook has never been executed, and every
visual claim about the new primitives and the four new icons is compile-and-lint only. The avatars
are the single exception — they were looked at, though not in the running app and not by a child.
