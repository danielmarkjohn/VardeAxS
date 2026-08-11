# Backlog — the index

Row-plus-pointer. A heavy item lives as one file under `backlog/` carrying its full record; this doc
keeps **severity · one-line statement · what it is blocked on · the link.** See
[`README.md`](README.md) rule 1 — an index that starts explaining has become the record again.

`ls backlog/` is the roster. No count is kept here; a count goes stale.

## How to read a row

**Severity** — 🔴 blocks a deployment or loses data · 🟠 wrong behaviour that reaches a person ·
🟡 real but survivable · 🟢 nice to have. 🔵 marks a refusal, which is not a severity.

**Filename prefix** — `DEFECT-` means the code as written does the wrong thing, or something the
repository itself documents does not happen. `IDEA-` means it was never built. Records with neither
prefix predate the 2026-08-07 fleet. The prefix is a claim about *kind*, never about confidence —
see the caveat below.

## ⚠️ The 2026-08-07 records are code reading, and nothing else

**Fifty records were written by four research agents on 2026-08-07 by reading source. Nothing was
executed, nothing was reproduced, no mutation was planted, no browser was opened.** Every defect
claim in them is a *suspicion with a named mutation attached* — the `Verify by:` line — and none of
those mutations has been run. Curating them into the sections below **did not promote any of them to
"known"**; it sorted them.

This project has been burned three times by a confident unverified claim, most recently a defect
written up as unlimited production payouts that turned out to be the spec harness. **Plant the
defect and watch the gate go red before you believe any row here.** Several have since been settled by
measurement rather than reading — the first-boot ruling
([D16](Decisions/DECIDED-D16-the-first-administrator-comes-from-configuration.md)), the open-chore
double payment, the flags enums and the generator defect all shipped on 2026-08-10, and each says so
in its own row.

Curation reduced the 50 to 49 distinct items — one duplicate pair, recorded under
[*Superseded*](#superseded--kept-never-deleted-readme-rule-5).

## Observed live — the only rows here that are not code reading

Found 2026-08-10 on the first run that ever loaded a page in a browser, against a real Chronicle, a
real MongoDB and a real Chrome. **These were seen, not inferred.** Full account of the run, including
what worked → [`backlog/NEVER-RUN-LIVE.md`](backlog/NEVER-RUN-LIVE.md).

- ✅ **All nine observable queries returned empty, and the configured Mongo port was being ignored.**
  Fixed: `Cratis:MongoDB:DirectConnection`. The dev image's bundled Mongo advertises its replica-set
  member as `localhost:27017` — the in-container address — so the driver treated the configured
  server as a seed and re-targeted there, discarding host and port. Proven live A/B on two ports:
  three avatars where there had been none. ⚠️ This was filed 🔴 *"nobody can sign in"*; that was an
  **over-claim** from correct observations — it is a development misconfiguration, not a production
  blocker, and the record says so. `slice.md` invariant 11 was wrong about the mechanism in both
  halves and is corrected.
  **Record → [`backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md`](backlog/DEFECT-PLATFORM-observable-queries-return-nothing.md).**

- ✅ **The avatar artwork is drawn** — twelve faces, and the picker showing Emily's unicorn, Pappa's
  bear and Mamma's fox was verified in a browser, so [D4](Decisions/README.md)'s *"Tap your own face"*
  is now literally true. Each SVG carries its own backdrop, so it is identical in both themes and a
  child learns one image. ⚠️ One follow-up from the live render: the unicorn reads slightly stern at
  picker size, and it is the avatar most likely to be chosen by the child this is for.

- 🟢 **The webfont is an unfinished setup step, not a fault.** `/assets/fonts/Lexend-Variable.woff2`
  404s, and `.frontend/index.css:39-45` carries the three-step instruction for fetching and placing
  it, with `--font-home` falling back through `system-ui`. ⚠️ Also filed first as a defect on the
  strength of a 404 alone. Worth doing — Lexend was chosen for legibility for a new reader — but
  nothing is broken.

- 🟡 **The greeting truncates on the wall tablet.** "Hi, Emily!" renders as "Hi, E…" at 1280×800 —
  worst on the primary surface, not on a narrow phone.

- 🟡 **The dev seeder waits on `IsConnected`, which is true before registration finishes** — and an
  unregistered projection answers *empty* rather than throwing, so the question "is the household
  empty?" gets a wrong *yes*. Bounded in the seeder; the same signal in production code would add a
  second administrator to a populated household, which no event can undo. Filed because the
  bootstrap author's first instinct was to copy it.
  **Record → [`backlog/DEFECT-PLATFORM-the-seeder-waits-on-the-wrong-signal.md`](backlog/DEFECT-PLATFORM-the-seeder-waits-on-the-wrong-signal.md).**

## Found while building, 2026-08-10 — measured, not read

- ✅ **A production Varde served a blank page to every device.** `GET /` answered **401 with an empty
  body** outside Development, as did every deep route, the manifest, the favicon and both bundle
  assets — while health returned 204 and the containers reported `Up`. The member picker is the only
  way anyone signs in, so there was no way out of it. Fixed: static files above `UseRouting`, and
  `.AllowAnonymous()` on the SPA fallback; both halves mutated separately to prove each is needed.
  ⚠️ It survived every gate because the authorization fallback policy is installed **only** outside
  Development, and every live run this project had done was Development. New standing guard:
  `scripts/production-reachability.sh`, which needs no Docker.
  **Record → [`backlog/DEFECT-PLATFORM-production-served-a-blank-page.md`](backlog/DEFECT-PLATFORM-production-served-a-blank-page.md).**

- 🟠 **A field left blank answers the household in English.** `"The value is required."` ships inside
  `Cratis.Arc.Chronicle`, so it ignores `Accept-Language`, and `for_messageParity` cannot see it
  because the repository does not author it. Arc rejects a missing concept **before** the validator
  runs — proven by a mutation that left an unconditional dereference green — so the translated
  Norwegian written for exactly these cases is unreachable. Also refutes the idea that a null-payload
  spec protects the `RuleFor(command => command)` form: it does not.
  **Record → [`backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md`](backlog/DEFECT-PLATFORM-an-omitted-field-answers-in-english.md).**

- ✅ **A child can now reach her own notification settings.** Ruled by mounting: `/house/inbox/settings`,
  `requires='member'`. The parent shell keeps its own route to the same page. Verified in a browser as
  Emily — the seeded household's only child — not by reading.
  **Record → [`backlog/IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md`](backlog/IDEA-PEOPLE-a-child-cannot-reach-her-own-notification-settings.md).**

- ✅ **The second integrator pass is done.** The date logic turned out to be in five modules, not
  four, and `formatDay` meant two different things — lifting them under one name would have silently
  changed Kitchen's grid. Now `Locales/dates.ts`, chosen because it carries zero runtime imports and
  so can be re-exported by a pure state module. The Inbox badge moved off the escalation token, and
  `role='list'` became `PlainList`. ⚠️ Still owed: `Sheet`/`CommandDialog` do not compose, so the two
  new date fields are unused.
  **Record → [`backlog/IDEA-HOME-the-second-integrator-pass.md`](backlog/IDEA-HOME-the-second-integrator-pass.md).**

- ✅ **`ForOccasion` is callable again.** The proxy generator drops enum query parameters —
  `IsQueryParameter` admits primitives, concepts and enumerables of those, and an enum matches none,
  so a caller's argument was reclassified as an injected dependency. The tell that it is a bug: a
  *nullable* enum is carried, because the nullable clause admits it by accident. Fixed by taking the
  `DishOccasions` mask the read model already holds. The upstream bug report is written up in
  [`agent-reports/2026-08-10-session-reports.md`](agent-reports/2026-08-10-session-reports.md), along
  with the measured table of which parameter types survive generation.

## Do now — blocked on nothing

- ✅ **No `[Flags]` enum reaches an event or a read model any more.** All three masks ride an `int`
  concept — `ChoreSchedule`, `DishProteins`, `DishOccasions`, `RoutineDays` — each with a
  `…nobody_named` projection spec beside it that goes red if somebody simplifies it back.
  **Record → [`backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md`](backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md).**

- 🟠 **Changing an event property's type makes every event already stored unreadable**, and the two
  fixes above are both that change. Cost an hour of misdiagnosis: it surfaces as an opaque query
  exception and reads exactly like a projection bug.
  **Record → [`backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md`](backlog/EVENT-SHAPE-CHANGE-BREAKS-STORED-EVENTS.md).**

- ✅ **The frontend has been served against the running API.** ⚠️ This row said *"no browser has loaded
  a page"* while the *Observed live* section two screens above opened with *"the first run that ever
  loaded a page in a browser"* — the same file, both claims, the index disagreeing with itself. The
  record was corrected on the day and the row was not.
  **Record → [`backlog/NEVER-RUN-LIVE.md`](backlog/NEVER-RUN-LIVE.md).**

- 🟠 **Dependencies are behind, Cratis included** — Chronicle is two minors back, and four analyzer
  packages have majors waiting that will surface new warnings against a zero-warning gate.
  **Record → [`backlog/DEPENDENCY-UPGRADE.md`](backlog/DEPENDENCY-UPGRADE.md).**

- 🟡 **The `[ChildrenFrom]` + `[AddFrom]` conflict is unverified against a real kernel.** Reproduced
  in the spec harness and traced to `Cratis.Chronicle.Testing`; the kernel re-resolves per child and
  by code reading does not share it — but that reading has never been executed.
  **Record → [`backlog/CHILDRENFROM-KERNEL-UNVERIFIED.md`](backlog/CHILDRENFROM-KERNEL-UNVERIFIED.md).**

## In flight — ruled or being fixed right now

The only two items on this page that are being actively worked. Both are still code reading until
the spec that proves each one goes red.

- 🔴 **A production Varde cannot be bootstrapped at all** — `Members/Add` is Administrator-only and a
  fresh store has no members. **Ruled 2026-08-10 as
  [D16](Decisions/DECIDED-D16-the-first-administrator-comes-from-configuration.md)**: the first
  administrator comes from configuration at boot. Implementation in flight in a separate session.
  → [`backlog/DEFECT-PLATFORM-first-boot-has-no-way-in.md`](backlog/DEFECT-PLATFORM-first-boot-has-no-way-in.md)

- 🟠 **An open chore is one job and two payments** — `Board.cs` shows every `AssignedTo == NotSet`
  chore to everybody while `CompleteValidator` reads only the caller's log, so two children can be
  paid in full for one washed car. Dormant with one child. `scripts/smoke.sh` would not catch it.
  Also filed as `agent-reports/research-feature-opportunities.md` §1.
  → [`backlog/DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md`](backlog/DEFECT-CHORES-an-open-chore-is-done-once-and-paid-twice.md)

## Defects — the code does the wrong thing, none of it reproduced

- ✅ **A chore can be changed.** `Chores/Amend` amends in place, so the `ChoreId` the once-a-day guard
  reads survives a reprice. `Chores/` now holds `Define`, `Amend`, `Describe`, `Complete`, `Decline`,
  `Retire`, `Board`, `Catalog` and `Ceiling`.
  → [`backlog/DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md`](backlog/DEFECT-CHORES-a-chore-can-only-be-replaced-never-changed.md)

- 🟡 **Three of `MemberPreferences`' twelve dimensions still have no consumer**, each for a different
  reason: `TimeDisplay` cannot be built today, `ShowMoneyWaiting` is genuinely open, `TickSteps`
  probably belongs in the removed column. Nine now have a control and a consumer.
  → [`backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md`](backlog/DEFECT-PEOPLE-the-sensory-settings-are-unreachable.md)
  ⚠️ Two records describe this one defect and only that one is corrected; the other is superseded.
  → [`backlog/DEFECT-PEOPLE-preferences-nothing-can-honour.md`](backlog/DEFECT-PEOPLE-preferences-nothing-can-honour.md)

- 🟠 **`docker compose down -v` is the repository's printed recovery for an empty board, and for one
  of the two causes it destroys the household's entire event log.** Both `scripts/smoke.sh` and
  `.ai/rules/slice.md` say it. The correct recovery for the other cause is a replay, never run here.
  → [`backlog/DEFECT-PLATFORM-replay-is-the-recovery-a-wipe-is-not.md`](backlog/DEFECT-PLATFORM-replay-is-the-recovery-a-wipe-is-not.md)

- 🟠 **`HouseholdClock` falls back to UTC silently and `Household:TimeZone` is set nowhere in
  `deploy/`**, which puts the board a whole day behind for the last two hours of every evening.
  Blocked on nothing. The frontend half — an open board rolling over at midnight — is unbuilt.
  → [`backlog/DEFECT-PLATFORM-the-day-boundary-is-unguarded.md`](backlog/DEFECT-PLATFORM-the-day-boundary-is-unguarded.md)

- 🟡 **`MemberRole`'s own documentation claims a constraint enforces exactly one administrator and
  that a teenager can be promoted — neither is true.** The only constraint in `Household/` is on
  display names, and no `SetRole` command or `MemberRoleChanged` event exists. Blocked on nothing.
  → [`backlog/DEFECT-PEOPLE-a-member-cannot-change-role.md`](backlog/DEFECT-PEOPLE-a-member-cannot-change-role.md)

## Turns on D15 — re-read each one before touching it

[D15](Decisions/DECIDED-D15-notifications-are-pull-only.md) ruled notifications **pull only, never
push**, and names the first three of these itself: *"the curation pass should re-point rather than
silently close them."* Re-pointed here, not rewritten — the records still argue for a transport that
D15 refuses.

- 🟠 **Nothing coalesces deliveries** — ten completions on a Saturday morning are ten notifications,
  against `NOTIFICATIONS.md` §4. **D15 closes this**: batching a transport matters only if there is
  a transport.
  → [`backlog/DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md`](backlog/DEFECT-PEOPLE-the-digest-batches-a-screen-not-a-phone.md)

- 🟠 **A reward claimed at bedtime reaches nobody, ever** — quiet hours drop a delivery instead of
  deferring it. **D15 refuses the fix and the problem survives**: the inbox badge becomes the only
  mechanism and has to be visible where a parent already looks. Needs rewriting around that.
  → [`backlog/DEFECT-PEOPLE-a-claim-made-at-bedtime-reaches-nobody-ever.md`](backlog/DEFECT-PEOPLE-a-claim-made-at-bedtime-reaches-nobody-ever.md)

- 🟡 **A household task handed to somebody tells them nothing.** **D15 says it probably survives** —
  only the delivery half is refused. Its real blocker is unchanged: `TaskAdded` lands on the task's
  stream, not the owner's, so no inbox reducer can see it.
  → [`backlog/IDEA-PEOPLE-an-assigned-task-tells-nobody.md`](backlog/IDEA-PEOPLE-an-assigned-task-tells-nobody.md)

- 🟡 **Quiet hours are one window and a household's evening has two** — dinner cannot be protected
  separately from bedtime. Not named by D15; read it against D15 first, because a second window
  gates a transport that may no longer exist. ⚠️ Cheapest now — no `QuietHoursSet` has been stored.
  → [`backlog/IDEA-PEOPLE-the-evening-is-not-only-after-nine.md`](backlog/IDEA-PEOPLE-the-evening-is-not-only-after-nine.md)

## Blocked on a ruling

- 🔵 **Unconditional ukelønn is refused, not blocked.** The owner ruled on it; every other number in
  Varde records **an act**, and an accrual records the passage of time. ⚠️ This row said *"blocked on
  the owner"* after the owner had answered, which is the one wording that invites an agent to go and
  ask again. It has a standing invitation in D2's own Scope and is ranked first of five in the
  ideation report, so read the refusal before proposing it.
  → [`backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md`](backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md)

- 🟡 **Seasons are not built.** A ~12-week arc resetting the level but never money or badges. The
  research argues it fixes the deceleration treadmill, the week-4 novelty cliff and the return cost
  in one mechanic. Blocked on whether the owner wants it — and on
  [D3](Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md), which as written forbids the
  reset.

- ✅ **Payday is one confirm for the whole household.** The D3 question was answered by the ordering:
  `Queue` sorts by role then name, never by amount, because arranging the household by what each is
  owed is a ranking.
  → [`backlog/IDEA-CHORES-payday-is-four-conversations-instead-of-one.md`](backlog/IDEA-CHORES-payday-is-four-conversations-instead-of-one.md)

- 🟡 **A chore belonging to somebody who is away is offered to nobody**, and the table still has to
  be set. Blocked on the owner: when somebody is away, does their work become the household's, or
  does it pause?
  → [`backlog/IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md`](backlog/IDEA-CHORES-a-chore-belonging-to-somebody-who-is-away-is-offered-to-nobody.md)

- 🟠 **`UX.md` §4.1 specifies per-member levels, XP bars and outstanding counts on the always-on
  kitchen display, and that contradicts [D3](Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md).**
  Nothing is built, so this costs a design decision and no code — and `UX.md` needs editing either
  way. **Decide with the row below it: same screen.**
  → [`backlog/IDEA-PEOPLE-the-ambient-board-publishes-each-persons-day.md`](backlog/IDEA-PEOPLE-the-ambient-board-publishes-each-persons-day.md)

- 🟠 **The wall tablet is a sign-in screen for twenty-three hours a day** — `useIdleSignOut` returns
  to the member picker before the ambient dim fires, and every module's content is now drawn by a
  screen somebody has to navigate to. Blocked on a ruling: is ambient content a second anonymous
  query or a standing kiosk session?
  → [`backlog/IDEA-PLATFORM-the-wall-tablet-shows-a-sign-in-screen-all-day.md`](backlog/IDEA-PLATFORM-the-wall-tablet-shows-a-sign-in-screen-all-day.md)

## Chores, rewards and progression

- 🟠 **A claimed treat discharges a debt the app tracks and creates one it does not** — `RewardClaimed`
  has no `ClaimId` and there is no `RewardGranted`, so nothing records whether the filmkveld happened.
  Blocked on nothing.
  → [`backlog/IDEA-CHORES-a-claimed-treat-is-a-promise-nobody-tracks.md`](backlog/IDEA-CHORES-a-claimed-treat-is-a-promise-nobody-tracks.md)

- 🟠 **The balance cannot be explained to either person** — `RewardClaimed` and `RewardSettled` carry
  no date, so the three facts that move a member's money cannot be put in order. Blocked on nothing,
  but land the two event-shape changes with the others.
  → [`backlog/IDEA-CHORES-the-balance-cannot-be-explained-to-either-person.md`](backlog/IDEA-CHORES-the-balance-cannot-be-explained-to-either-person.md)

- 🟡 **A chore is a line of Norwegian text and the primary user is still learning to read one** — a
  `ChoreGlyph` on the definition. Blocked on nothing. **Half of one deliverable with the row below**
  (`research-feature-opportunities.md` §3 treats picture and voice as one).
  → [`backlog/IDEA-CHORES-a-chore-has-no-picture.md`](backlog/IDEA-CHORES-a-chore-has-no-picture.md)

- 🟡 **The board cannot be heard** — no `speechSynthesis` call exists anywhere in `Source/Varde`
  (confirmed). Tap-to-hear, never autoplay. Blocked on nothing; an `nb-NO` voice on the household's
  tablet is unverified and the feature is worth nothing without one.
  → [`backlog/IDEA-CHORES-the-board-cannot-be-heard.md`](backlog/IDEA-CHORES-the-board-cannot-be-heard.md)

- 🟡 **A chore can be outgrown and the only thing the app can do is delete it for everybody** —
  `Retire` is household-wide and permanent; graduation is per-member and Plikt-only. Blocked on
  nothing; the record names its own D3 risk.
  → [`backlog/IDEA-CHORES-a-chore-can-be-outgrown-but-only-deleted.md`](backlog/IDEA-CHORES-a-chore-can-be-outgrown-but-only-deleted.md)

- 🟡 **On a bad day the board is exactly as long as it was on a good one** — «Rolig dag», a control
  the member reaches for and the app never asks about. Specified in `NEURODIVERGENCE.md` §3.9/§5.3
  and never filed. Blocked on nothing; four to five slices, the largest in the set.
  → [`backlog/IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md`](backlog/IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md)

- 🟡 **A chore nobody has done for a month is news about the chore** — a parent-only catalogue
  signal, never about a person, never a rate. Blocked on nothing; walks closest to D3 of anything
  here.
  → [`backlog/IDEA-CHORES-a-chore-nobody-does-is-news-about-the-chore.md`](backlog/IDEA-CHORES-a-chore-nobody-does-is-news-about-the-chore.md)

- 🟡 **Skjermtid is priced, and for some people it is a regulation strategy rather than a treat** —
  an always-available reward that cannot be priced or claimed. Blocked on nothing; this is a values
  call the household is entitled to decline.
  → [`backlog/IDEA-CHORES-a-treat-that-is-a-lifeline-must-not-be-for-sale.md`](backlog/IDEA-CHORES-a-treat-that-is-a-lifeline-must-not-be-for-sale.md)

- 🟡 **The curve runs to level 50 and the ladder is authored to 15**, so past the top levelling keeps
  counting and stops meaning anything. Blocked on nothing. ⚠️ Also records that `Levelling.cs`'s
  `<remarks>` still predict the decay curve [D1](Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)
  deleted — that half is a documentation defect, fixable on its own.
  → [`backlog/IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md`](backlog/IDEA-CHORES-the-ladder-is-authored-to-fifteen-and-the-curve-runs-to-fifty.md)

## The household — kitchen, lists, tasks, calendar

- ✅ **Something asks the registry which dinners make themselves.** `Kitchen/Tonight` —
  `WhatMakesItself`, all three roles, drawn as `<TonightPanel/>` under the meal week's header.
  → [`backlog/IDEA-HOME-what-can-we-eat-tonight.md`](backlog/IDEA-HOME-what-can-we-eat-tonight.md)

- 🟠 **The calendar can say what is on today; it cannot say what is next** — `IHouseholdClock` only
  exposes `Today()`, so "is it on right now" cannot be computed at all, though `CALENDAR.md` §1 says
  it is. Blocked on nothing technical; ask first whether the child is the calendar's user.
  → [`backlog/IDEA-HOME-what-today-looks-like-at-seven.md`](backlog/IDEA-HOME-what-today-looks-like-at-seven.md)

- 🟠 **The one surface built for two people at once is the only one that is not live** —
  `HouseholdList.ListById` and `ActiveLists` are one-shot reads while every sibling query is an
  observable. Blocked on whether Chronicle can observe a single instance by key.
  → [`backlog/IDEA-HOME-two-phones-one-shopping-trip.md`](backlog/IDEA-HOME-two-phones-one-shopping-trip.md)

- 🟠 **There is no way to volunteer** — taking an unassigned household task goes through
  parents-only `Tasks/Reassign`, so taking work onto yourself needs somebody with authority.
  Blocked on nothing; reuses the existing `TaskReassigned` event.
  → [`backlog/IDEA-HOME-taking-a-task-nobody-owns.md`](backlog/IDEA-HOME-taking-a-task-nobody-owns.md)

- 🟠 **Eating the leftovers is recorded as cooking it again**, so one pot of fårikål over three
  nights becomes three makings and the registry's memory of how often a dish is made is wrong.
  Blocked on nothing; additive field, sentinel-safe for stored events.
  → [`backlog/IDEA-HOME-leftovers-are-not-a-second-cooking.md`](backlog/IDEA-HOME-leftovers-are-not-a-second-cooking.md)

- 🟡 **Nothing gets from the week's plan onto the handleliste** — the two things a household does
  every week are planned in modules that do not touch. Blocked on the same one-way-arrow question as
  the meal-planner row below: which module reads which.
  → [`backlog/IDEA-HOME-from-the-plan-to-the-handleliste.md`](backlog/IDEA-HOME-from-the-plan-to-the-handleliste.md)

- 🟡 **The meal planner cannot see the calendar**, so a Project-effort dinner lands on the training
  evening. Blocked on nothing. ⚠️ Competes with *what can we eat tonight* above — the record argues
  that if dinner is decided at 16:40 every day, this one is furniture. Build one.
  → [`backlog/IDEA-HOME-plan-the-week-against-the-week.md`](backlog/IDEA-HOME-plan-the-week-against-the-week.md)

- 🟡 **Fredagstaco is typed in fifty-two times a year** — Kitchen can plan one dish onto one day and
  nothing else, while Calendar solved recurrence next door with pure arithmetic. Blocked on nothing.
  → [`backlog/IDEA-HOME-a-standing-weekly-shape.md`](backlog/IDEA-HOME-a-standing-weekly-shape.md)

- 🟡 **Nothing notices that Thursday at 17:00 has two people in two places** — no query detects two
  timed occurrences owned by different members overlapping. Blocked on nothing; must never become a
  notification.
  → [`backlog/IDEA-HOME-two-things-at-the-same-time.md`](backlog/IDEA-HOME-two-things-at-the-same-time.md)

- 🟡 **The shopping list is served from a box at home and nothing can be captured without it** —
  `AddItem.Handle()` mints `ItemId` server-side, and the design brief's stated reason for that does
  not hold for a GUID. Backend half blocked on nothing; the offline queue waits behind a browser.
  → [`backlog/IDEA-HOME-the-list-in-a-shop-with-no-signal.md`](backlog/IDEA-HOME-the-list-in-a-shop-with-no-signal.md)

- 🟡 **A list can only grow, because no line knows how old it is** — `ListItem` carries no date, so
  nothing can show or sort by which lines nobody ever ticks. Blocked on nothing; additive.
  → [`backlog/IDEA-HOME-a-list-line-has-no-age.md`](backlog/IDEA-HOME-a-list-line-has-no-age.md)

## People — routines, surfaces and the member lifecycle

- ✅ **The model says where a job starts and what finished looks like.** `Chores/Describe` is built in
  full — the command, the rationale field, `DescribeChoreDialog.tsx`, `describeChoreState.ts` and its
  specs — and reachable from `Chores/Catalog/ChoresPage.tsx:10`.
  → [`backlog/IDEA-PEOPLE-the-first-move-and-what-finished-looks-like.md`](backlog/IDEA-PEOPLE-the-first-move-and-what-finished-looks-like.md)

- 🟡 **Nobody ever leaves, and the picker is the first thing a child sees** — `MemberJoinedHousehold`
  is a member's only lifecycle event. Blocked on nothing for step-back/rejoin; shares its
  last-administrator floor with the role-change defect above.
  → [`backlog/IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house.md`](backlog/IDEA-PEOPLE-a-member-who-is-no-longer-in-the-house.md)

- 🟡 **A routine that stopped halfway has no way to be over** — the chore board got
  [D10](Decisions/DECIDED-D10-a-decline-is-free.md)'s exit and the routine did not, so
  `StepsRemaining` reports all day. Blocked on nothing; D10's reasoning applied to the second surface.
  → [`backlog/IDEA-PEOPLE-a-morning-that-stopped-halfway.md`](backlog/IDEA-PEOPLE-a-morning-that-stopped-halfway.md)

- 🟡 **The child-surface reading floors are prose and nothing checks them** — `UX.md` §5 calls them
  floors whose breach is a regression, and exactly one is enforced. Blocked on one decision: which
  locale keys are child-surface keys.
  → [`backlog/IDEA-PEOPLE-the-child-surface-floors-are-prose.md`](backlog/IDEA-PEOPLE-the-child-surface-floors-are-prose.md)

- 🟡 **Rehearsal is one tap and the evidence is about saying the plan out loud** — `HasBeenRehearsed`
  goes true from a button a parent can press with the child upstairs. Core flow blocked on nothing;
  the "changed since rehearsed" half is blocked on the owner.
  → [`backlog/IDEA-PEOPLE-rehearsal-is-a-tap-not-a-walkthrough.md`](backlog/IDEA-PEOPLE-rehearsal-is-a-tap-not-a-walkthrough.md)

- 🟡 **A routine step and the chore it completes are one thing shown twice** — the bridge works and
  is invisible from both ends, so a tick changes a card on another screen with nothing to explain it.
  Blocked on nothing.
  → [`backlog/IDEA-PEOPLE-a-step-and-its-chore-are-one-thing-shown-twice.md`](backlog/IDEA-PEOPLE-a-step-and-its-chore-are-one-thing-shown-twice.md)

## Platform, deployment and gates

- 🟠 **The backup has never been restored, and two volumes are not in it** — `deploy/README.md` says
  to run the restore once and it has not been run; `caddy-data` and `chronicle-data-protection` are
  outside the dump and `mongodump` runs without `--oplog`. Blocked on nothing. Becomes 🔴 the day a
  real household's data exists.
  → [`backlog/IDEA-PLATFORM-the-restore-has-never-been-run.md`](backlog/IDEA-PLATFORM-the-restore-has-never-been-run.md)

- 🟡 **No gate in the *phase workflow* renders a component** — the CSS layer order, `resolve.dedupe`
  and the observable queries are unchecked by `compile`/`lint`/`test`/`build`. ⚠️ Two thirds of this
  row expired: `node scripts/browser-check.mjs` exists and has been the deciding instrument several
  times, and the count was **52 `.tsx` files** against **126** today. The transport is
  Server-Sent Events, not the websocket this row named.
  → [`backlog/IDEA-PLATFORM-one-browser-path-the-gates-cannot-reach.md`](backlog/IDEA-PLATFORM-one-browser-path-the-gates-cannot-reach.md)

- 🟠 **A tap that meets a dropped connection is simply lost**, on the device most likely to have a
  marginal connection and the user least able to interpret a failure — and `Complete` is already
  idempotent per day, so retrying is safe. Blocked on nothing.
  → [`backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md`](backlog/IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md)

- 🟠 **HTTPS on the LAN gates a whole class of capability and the manifest is a stub** — one
  non-maskable icon and light-only colours behind `index.html`'s "Installable PWA" claim. Blocked on
  nothing. ⚠️ The record also says the manifest names the app "Home"; it now says "Varde" — that
  half is stale, the rest holds.
  → [`backlog/IDEA-PLATFORM-the-lan-is-not-a-secure-context.md`](backlog/IDEA-PLATFORM-the-lan-is-not-a-secure-context.md)

- 🟡 **A real household starts with an empty ladder** and cannot see the design it just installed;
  the nine-chore starter shape exists only in the dev seeder. Blocked on
  [D16](Decisions/DECIDED-D16-the-first-administrator-comes-from-configuration.md) landing first —
  this is content, not access.
  → [`backlog/IDEA-PLATFORM-a-real-household-starts-with-an-empty-ladder.md`](backlog/IDEA-PLATFORM-a-real-household-starts-with-an-empty-ladder.md)

- 🟡 **Two screens load every completion anyone has ever made** — `MemberProfile.Everyone` and the
  payout queue each read every `MemberCompletionLog` in full. Correct as written. Blocked on
  nothing: the work is to measure the slope and write the trigger down, not to fix it yet.
  → [`backlog/IDEA-PLATFORM-every-screen-reads-every-completion-ever.md`](backlog/IDEA-PLATFORM-every-screen-reads-every-completion-ever.md)

- 🟡 **A child should be able to leave with her own history** — ten years of her life in a database
  in her parents' house, with no export. Not a compliance feature and must not be argued as one.
  Blocked on nothing; the PIN verifier must never enter the archive.
  → [`backlog/IDEA-PLATFORM-a-child-can-leave-with-her-own-history.md`](backlog/IDEA-PLATFORM-a-child-can-leave-with-her-own-history.md)

## Refused — filed so the next pass does not re-derive it

- 🔵 **Cross-module search does not earn its place, and probably never will.** A corpus of ~40
  hand-maintained items across the whole app. The record names the one trigger that would reverse
  the refusal: `Kitchen/Registry`, the only read model unbounded by hand.
  → [`backlog/IDEA-PLATFORM-cross-module-search-does-not-earn-its-place.md`](backlog/IDEA-PLATFORM-cross-module-search-does-not-earn-its-place.md)

## Superseded — kept, never deleted (README rule 5)

- 🟡 **«Rolig dag», filed a second time** by an agent who could not see the first. Same command, same
  event, same two-date read model, same refusal to let a parent declare it. Superseded by
  [`backlog/IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md`](backlog/IDEA-CHORES-a-quiet-day-is-a-control-not-a-question.md);
  kept because two arguments survive only here and the survivor points back at them.
  → [`backlog/IDEA-PEOPLE-a-quiet-day-is-a-fact-with-no-history.md`](backlog/IDEA-PEOPLE-a-quiet-day-is-a-fact-with-no-history.md)

## Named in the reports, with no record of its own

The four reports in [`agent-reports/`](agent-reports/) carry findings that never became a file.
Listed so curation does not lose them; the report section *is* the record.

- ✅ **Rewards is specced.** `Claim/when_claiming_a_reward/`, `Catalog/Offer/when_offering_a_reward/`,
  `Queue/for_PayoutQueueEntry/`, `Queue/for_payoutQueueState/` and `Showcase/for_RewardShowcase/` all
  exist — ten `when_*` folders across the module. → `agent-reports/research-spec-false-greens.md` §1.

- 🟡 **Nine blanket `ShouldHaveValidationErrors()` assertions are back**, seven of them in slices
  written *after* the 60 were swept to 0: four in `Chores/Describe`, two in `Chores/Amend`, one in
  `Rewards/PayOut`. ⚠️ The sweep held for a day because the *instruction* was never changed —
  `.ai/rules/specs.md`, `add-slice` and `write-specs` all still prescribed the blanket form until
  2026-08-11. All three are corrected; the nine call sites are not.
  → `agent-reports/research-spec-false-greens.md` §2.

- ✅ **The savings bar measures total ever earned** ([D14](Decisions/DECIDED-D14-a-savings-bar-measures-total-ever-earned.md)),
  live-verified in both directions, and `Rewards/Showcase/for_RewardShowcase/` exists — this row said
  it had no spec folder at all.

- 🟠 **Nine deployment gaps have no record here** — ephemeral Data Protection keys signing everyone
  out on restart, no log rotation, no healthcheck or deterministic boot, CI never run, no post-deploy
  check, placeholder Caddy hostnames, floating `mongo` tag, host `.env` permissions.
  → `agent-reports/research-deployment-readiness.md` §2, gaps 2–5, 7, 9, 10, 12, 13.

## Done — kept because the reasoning stays checkable (README rule 5)

- ✅ **The rename to Varde is complete, code and repository.** The GitHub repository is now
  `woksin/Varde`, so `publish.yml` pushes the image `deploy/` has always pulled — the last thing
  between a published build and a deployment. `HomeJsonSerialization` and its spec folder are
  renamed too. ⚠️ The working *directory* stays `HomeApp` on purpose: `docker compose` derives its
  project name from it, and `smoke.sh`'s `CHRONICLE` default depends on that.
  **Record → [`backlog/RENAME-TO-VARDE.md`](backlog/RENAME-TO-VARDE.md).**

- ✅ **The same chore could be completed repeatedly in one day.** **Not reproducible on current code**
  — verified live, three posts, second and third refused, balance moved once. ⚠️ Three claims in the
  original record were **wrong** and are corrected in place: the store had *not* been destroyed, the
  chore was a **Plikt paying 0 kr** rather than an Oppdrag, and a spec *can* guard the rule (four go
  red). The `Release` hypothesis is **refuted** — the reproduction ran with a signed-in member. The
  real cause was reading a store written by a build whose event shape had changed. Standing guard:
  `scripts/smoke.sh`, proven able to fail.
  **Record → [`backlog/DUPLICATE-COMPLETION-LIVE.md`](backlog/DUPLICATE-COMPLETION-LIVE.md).**

- ✅ **Child sign-in required a PIN**, so [D4](Decisions/README.md) had landed on the frontend only.
  Shipped as [D12](Decisions/DECIDED-D12-a-member-may-have-no-credential-at-all.md).
  **Record → [`backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md`](backlog/CHILD-SIGN-IN-STILL-REQUIRES-A-PIN.md).**

- ✅ **eslint linted the generated proxies and they did not pass** — 43 errors. Fixed with
  `@cratis/eslint-plugin-arc`'s `skip-generated-proxies` processor, which keys on the `@generated by
  Cratis` banner rather than on a path. `yarn lint` and `yarn lint:ci` exit 0; a census measured 192
  hand-written files linted and 0 of 93 proxies, no omissions either way. ⚠️ This row was filed under
  *Done* while the gate was still red — it had a diagnosis, not a fix.
  **Record → [`backlog/ESLINT-LINTS-GENERATED-PROXIES.md`](backlog/ESLINT-LINTS-GENERATED-PROXIES.md).**
