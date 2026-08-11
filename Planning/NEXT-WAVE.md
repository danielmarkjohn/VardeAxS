# The next wave — scoped, sequenced, not started

The brief outlives the agent that was going to do it. This file is rewritten each time a wave lands;
it is never a log of what happened, which is [`SESSION_HANDOVER.md`](SESSION_HANDOVER.md)'s job.

Every agent brief here needs the same preamble: the traps in
[`../.ai/rules/general.md`](../.ai/rules/general.md) — the machine section especially — the
invariants in [`../.ai/rules/slice.md`](../.ai/rules/slice.md), and **`isolation: "worktree"` for
anything that builds**, with the `.globalconfig` correction, or the warning gate measures nothing.

⚠️ **Open every brief with a version check.** Agent worktrees are cut from a commit ~185 behind
`main`, silently: clean `git status`, correct branch name, and every path in the brief missing. Four
agents hit it in one batch, and one of them nearly concluded its *task* was wrong rather than its
tree. The fix from inside is `git merge --ff-only main`.

⚠️ **Never start the app with bare `dotnet run`.** Use `./scripts/dev.sh up` then
`./scripts/dev.sh run`. The defaults reach another project's Chronicle on this machine and the app
reports itself healthy while doing it.

---

## The ordering principle

**Design before code, and the design is written down.** Phase 0 in `general.md` is not paperwork: name
the Module, Feature, Slice and slice type, decide what the *fact* is and whose stream it lands on,
and say what you are deliberately **not** modelling. Most of this project's expensive mistakes were
model mistakes wearing an implementation costume, and the deliberate absences are the load-bearing
half of the domain.

Everything below is ordered by *what unblocks the most other work*, not by size.

---

## In flight right now

Do not start any of these; take a brief from the next section instead.

Dispatched 2026-08-11, wave two — all five in worktrees off `53b2be3`, with disjoint file lists:

| | What | Files it holds |
|---|---|---|
| F | ✅ **landed** — the sensory preferences: `Celebration`, `Motion`, `Palette` shipped with a consumer each; `TimeDisplay` deliberately has no control and **cannot have one** — `AnchorWithClock` wants a clock time beside an anchor and no such time exists in the model, which `Routines/Anchor.cs` forbids adding | merged `09fdea8` |
| G | ✅ **landed** — `BoardCap` and `Steps`; `BoardOrder` deliberately not built (`Mine` means an order she arranged, and there is no arrangement event — a control would be this defect one layer deeper); `ShowComingSoon` **never existed** | merged |
| H | ✅ **landed** — `Chores/Amend` (§1.3) and the minutes calculator (§1.4) | merged |
| I | ✅ **landed** — the weekly board ceiling (§1.5), with the member multiplier | merged |
| J | ✅ **landed** — research: what a second child does to every screen | [`agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md`](agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md) |
| K | ✅ **landed** — the reachability audit, re-run from scratch at `c92b4e0` | [`backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md`](backlog/DEFECT-PLATFORM-commands-nobody-can-reach.md) |
| L | **§1.0 and the five role/route mismatches** — a child's way into the household shell, then `Notifications/Preferences/Set`, `Planning/Tasks` ×3, `Routines/Rehearsal`, `Household/Periods` | the two shells, `ParentHomePage`, `Locales/*/app.ts`, and the four mismatched modules |
| M | **Research: what breaks when she is ten** — read-only | writes one report, nothing else |

⚠️ **F and G split one defect record between them, and the split is the risky part.** The rule the
record exists to enforce is *control and consumer in the same change*; two agents each honouring it
for their own four dimensions satisfies it only if **both** land. If one fails, the other's switches
must not ship alone.

Earlier waves, status not re-verified since dispatch:

| | What | Where the design lives |
|---|---|---|
| A | **The parent home** — one screen answering *what needs me*: money owed, unread, tasks due. Also carries D15's inbox badge into the parent shell, discharging the promise D15 traded push away for | [`agent-reports/2026-08-10-what-varde-should-become.md`](agent-reports/2026-08-10-what-varde-should-become.md) idea 2 |
| B | **Draft persistence** — a half-filled form survives the 90-second kiosk sign-out and a navigation | [`backlog/DEFECT-PEOPLE-a-half-filled-form-does-not-survive-being-interrupted.md`](backlog/DEFECT-PEOPLE-a-half-filled-form-does-not-survive-being-interrupted.md) |
| C | **`Kitchen/Tonight`** — *what could we eat tonight that does not need me?* The module defends the `MakesItself` tag on this exact use and never built the query | `design/KITCHEN.md` §4 |
| E | **Household periods** — so the board stops saying *etter skolen* through a nine-week sommerferie | writing `design/PERIODS.md` |

**The rule E turns on**, and the one to check hardest when it lands: **an absence must be structural,
not remembered.** No period may produce a catch-up list, because that is a debt ledger with a holiday
as its excuse.

⛔ **A sixth was started and stopped: ukelønn.** Refused by the owner —
[`backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md`](backlog/REFUSED-MONEY-ukelonn-as-an-accruing-balance.md).
⚠️ It has a standing invitation in D2's own Scope and is ranked **first of five** in the ideation
report, so an agent reading either will propose it again. Read the refusal before doing so: the
short form is that every other number in Varde records **an act**, and an accrual records the
passage of time.

---

## 1. Next, and nothing blocks any of it

⚠️ **Three entries in this section were stale on 2026-08-11 — the work had shipped and the roadmap
had not been told.** They are recorded in §1b rather than deleted, because the lesson is about this
file: *a roadmap entry is a claim about the code, and it decays like any other.* Check §1 against the
tree before dispatching from it. All three were settled in under a minute by looking, and one of them
had been re-verified "by import path" the previous day — against a screen that has imported both
commands all along.

| | What | Why here |
|---|---|---|
| 1.0 | ⚠️ **A child can reach three screens. The server opens twelve to her.** Nothing in the app navigates a child into `/house/*` — `AppShell.tsx` only ever goes to `parentPathTo(…)` (`:287`, `:306`, `:410`), and the single edge into the household shell anywhere is `ParentHomePage.tsx:77`, which is parent-only *and* built only when `unread > 0` (`parentHomeState.ts:288`). With a clear inbox the shell has **no entrance at all** | The calendar, the meal week, the lists, the routines and **her own inbox** are open to her on the server and unreachable from her tablet — nine screens, ~20 commands. Six locale files document these as hers: `calendar.ts:5` says *"where a seven-year-old is a full reader"*, `notifications.ts:4` that the inbox is hers *"because being told what happened is not administration"*, `kitchen.ts:6` that `/house/meals` is *"written for anybody"*. This is D13's stated purpose defeated in practice, and it is the biggest instance yet of the shape this project keeps producing. ⚠️ D13 stays decided — *"the two shells are independent"* is a rule about **code sharing**, not a rule that a person may not walk between them, and mistaking the second for the first is how this survived |
| 1.3 | **Authoring is one-way.** `Define`, `Complete`, `Decline`, `Describe`, `Retire` — no edit, reprice, rename or duplicate, so changing a price means retire-and-redefine and a fresh `ChoreId` | Parent effort is *"the single biggest killer of apps in this category"*, and D1 made the parent author the ladder by hand. This is where that cost lands. ⚠️ The load-bearing constraint is that `ChoreCompleted` copies title, kind, reward and level **as they stood that day** — an amendment must not be able to reach a past completion, and that needs a spec, not an argument |
| 1.4 | **Estimated minutes as the default price of a chore** — a calculator in the form, **not a stored field** | D1's own stated cost, never addressed: a parent adjudicating *"what is emptying the dishwasher worth?"* every time. ⚠️ Do **not** store it: a stored estimate is one caller away from *"this should have taken ten minutes"*, and §4.12 warns that *"easy"* becomes an evaluation of the person the moment they find it hard. It must never reach a child's card |
| 1.5 | **Nothing totals what the published board can pay in a week** | The missing instrument for D1's bound — the ladder is safe *because* the weekly spend is the sum of jobs a parent actually published, and nobody can see that sum. ⚠️ It is a **ceiling, not a budget**: a budget has an overspend, an overspend has a culprit, and the culprit is a child who did too many chores. ⚠️ And the per-chore term is **not** `reward × scheduledDays` — see §1c |

### 1c. ⚠️ The weekly ceiling is wrong the day there are two children

`ChoreDefinition` carries `IsSharedWork`, and `Chores/Complete/Complete.cs:188` gates the
already-done-by-another rule on it. For the **default** case — `IsSharedWork: false` — a sibling's
completion blocks nobody and **both members are paid in full**. So the per-chore weekly term is
`reward × scheduledDays × the number of members it is on the board for`, and only shared work is
`reward × scheduledDays`.

The matched spec pair `and_a_sibling_already_did_this_ordinary_chore_today.cs` /
`…_shared_chore_today.cs` is byte-for-byte identical but for the flag, and the ordinary one's header
comment names the failure exactly: *"a household of two children paid half what it earned."*

⚠️ **Why this is worse than an arithmetic slip.** A ceiling that understates the maximum, silently,
is worse than no ceiling: it is a number a parent trusts while authoring, and it fails in the
direction of *"you can afford more than you can"* — the one direction a bound must never be wrong in.

⚠️ **The multiplier counts every member, not every child** — and the correction to that is worth more
than the original finding. This file first said the seeded household hides the bug because it holds
one child, so *"the two formulas are numerically identical in every browser check this project has
ever done."* **That was wrong**, and the agent building the slice said so with a measurement:
**parents do chores** — it is what makes it a family board, `Complete` names all three roles, and an
adult tapping one card would exceed a children-only bound. So the three-member seed does exercise
multipliers of 2 and 3. Measured: dropping the `IsSharedWork` handling moves the seeded figures from
**160/250 to 125/180**, which a browser check *would* have caught.

The error is instructive rather than embarrassing: it is the same shape as the six false claims in
[`SESSION_HANDOVER.md`](SESSION_HANDOVER.md) §2d — **plausible, specific, and reasoned from a
document that was correct about a different case.** "The primary user is seven" is true and
everywhere in the corpus, and it quietly recruited "child" as the unit of a rule whose actual unit is
"member". A correction arriving from the agent holding the code, against the coordinator who sent the
brief, is the behaviour this project wants.

Found by [`agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md`](agent-reports/2026-08-11-what-a-second-child-does-to-every-screen.md),
sent to the agent mid-build, and corrected back by it. **Shipped** in `Chores/Ceiling`.

## 1b. Landed, and this file said otherwise

| Was listed as | What is actually true | How it was settled |
|---|---|---|
| `Chores/Describe` not built | Built in full — `Describe.cs`, `DescribeChoreDialog.tsx`, `describeChoreState.ts`, specs, **and the rationale field**, whose `<remarks>` argue why it belongs on `Describe` rather than `Define`. Reachable: `Chores/Catalog/ChoresPage.tsx:10` | `ls` on the slice folder, then callers by import path |
| `Calendar/Events/Reschedule` and `Recur` have no caller | Both sheets are imported and rendered by `Calendar/Events/Detail/EventDetailPage.tsx:12-13`, and both render at lines 136 and 144 | Grep by **import path**, which is the method the stale entry itself prescribed |
| `RewardSettled` carries no settlement kind | `Source/Varde/Rewards/SettlementKind.cs` exists; `RewardSettled(RewardAmount, SettlementKind, MemberId)`; specs cover cash, savings and *nobody said how*; it reaches the browser through `payoutQueueState.ts` and `Notifications/Inbox/inboxState.ts` | Grep for the type across `.cs` and `.tsx` |

⚠️ **The `Reschedule`/`Recur` entry is the instructive one.** It carried a date and a method — *"verified
by import path on 2026-08-10"* — and the method it named was the one that disproves it. A verification
note is only worth what re-running it costs, and this one cost twenty seconds.

---

## 2. Waiting on the owner — none of these is an agent's call

Three of them came out of the same design pass and are recorded where the work would start, in
[`design/UX.md`](design/UX.md).

| | The question |
|---|---|
| 2.1 | **What replaces the profile week strip?** D3 rules out `3/3  2/2  1/3` — a completion rate and a trend about a person — and supplies nothing. [`agent-reports/2026-08-10-what-the-past-week-should-say.md`](agent-reports/2026-08-10-what-the-past-week-should-say.md) recommends dropping the grid entirely for a count-capped list, on the structural argument that a fixed frame with variable fill renders a quiet week as drawn emptiness. Its own runner-up is *show nothing beyond today* |
| 2.2 | **What does a levels-off member's tile show on the shared display?** D11 settles that her level must not be shown and not what goes there instead. `FamilyView` says *Turned off* on a signed-in screen; on an always-on kitchen display that is a new decision |
| 2.3 | **May the signed-out ambient screen serve per-member progress at all?** `Profile.Everyone` is `[Roles(...)]`, not anonymous. This is a security decision wearing a layout costume |
| 2.5 | ⚠️ **`design/NEURODIVERGENCE.md` contradicts itself.** §4.18 and §3.8 want completion numbers *"kept on the parent's view"*; §6.13 bans by name a compliance score *"proposed in good faith as 'just for me to keep an eye on things'"*. The research report argues §6.13 should win. The corpus cannot hold both |

---

## 3. Known and deliberately not scheduled

- **The Cratis upgrade** is blocked on a live stack: Chronicle 16.20 fails 420 specs against Arc 21.0
  and 34 against Arc 21.2. Not a code change — a version-matrix problem.
- **A backup has still never been restored.** Everything else in a deployment costs an evening to
  redo; the event store cannot be recovered, and the app's whole proposition is that the record
  accumulates. This is the one item on the whole plan that is unrecoverable if skipped.
- **No calendar client has ever subscribed to the ICS feed.** The guard is verified against a live
  Production run — no key 404, wrong key 404, right key 200 `text/calendar` — but every claim about
  Google and Apple accepting the output is from documentation, not a device.

---

## 4. Refused, on the record

Filed here so the next pass does not re-derive them in good faith.

- **Seasons.** A Season Level going 19 → 1 is a number on a child's screen going down, and D3 is
  *nothing may decrease*. Every mitigation offered has the same *shape* as the streak's, and D11
  already ruled on that shape: restraint cannot fix it, because the problem is structural rather than
  presentational. The three problems seasons were recruited to solve are gone — the treadmill died
  with D1, and the return cost is already zero, because nothing decays, expires or turns red.
- **Any parent-facing view of how a child is doing.** It will be proposed the day the parent home
  exists, in good faith, as *"just so I can keep an eye on things."* A trend creates a baseline, a
  baseline creates a deviation, and a deviation gets used in an argument — and during burnout a chart
  presents lost *capability* as declining *effort*. The one allowed shape is already carved out: a
  line in the **chore catalogue**, about the **chore** — «Denne har stått på tavla i fire uker uten å
  bli gjort.» Never on a member's board, never with a name first, never a count.
- **Notifications through the self-hoster's back door** — ntfy, Gotify, a Home Assistant webhook, a
  Telegram bot, a nightly digest e-mail. ⚠️ **This is the refusal most likely to be routed around**,
  because D15 argues against Web Push *specifically* and none of that machinery applies to
  `curl -d … ntfy.sh/varde`. The reasoning does not depend on the transport: *to a monotropic person
  an interruption is not a nudge, it is the destruction of a state that costs as much to rebuild as
  it cost to enter.* And the asymmetry settles it — the failure mode of pull-only is a parent
  forgetting to look, which a better badge fixes; the failure mode of push is the family muting the
  app, which nothing fixes and which is invisible until the app is already dead.
- **A chore two people do together** is *not* refused, but it is last. Nothing in Varde serves
  relatedness and it is the need a family app is uniquely placed to serve — but a household of three
  has few genuinely shared jobs, and if the card ever shows who ticked and who did not it is a
  compliance surface with a warm name. Cooperative only; never a compete type.
