# What Varde should become next

Product research, 2026-08-10, against the tree as it stood after every module gained a React surface.
Read: `domain.md`, `general.md`, all eleven ADR **files** (five have index rows and no file — see
below), seven design documents, all of `NEURODIVERGENCE.md`, the original product research, and a
code inventory of 45 commands, 47 events, 42 read models and both shell routing tables.

⚠️ **Everything here is grep and reading, not mutation.** Every *"X does not exist"* is a search
across `Source/Varde`, which is weaker than planting a defect. No build, no test, no browser.

**A correction the agent made against itself, worth keeping as the standard:** an earlier subagent
reported `NotificationDigest` had a proxy and no consumer. False — `Notifications/Inbox/InboxPage.tsx:10`
imports and renders it. It was checked *because* it was load-bearing.

---

## The five ideas, ranked

### 1. Ukelønn — a weekly amount that is not payment for anything

*"Emily gets 30 kr on Saturday because she lives here. Washing the car is extra."*

**An ADR asks for this in its own words.** [D2](../Decisions/DECIDED-D2-plikt-vs-oppdrag.md)'s Scope:
*"Open, and deliberately not built: an unconditional weekly ukelønn decoupled from the board
entirely."* The research behind it found 62% of Norwegian children receive lommepenger and **only
about 4 in 10 with tasks attached** — the majority Norwegian practice is decoupled, and Varde built
the minority one. **Every krone in this app is currently contingent on work**, which is the
arrangement D2 exists to guard against.

**Where the design is load-bearing rather than incidental:** there must be **no command that skips or
withholds a week.** An allowance that can be withheld is a fine, which is a penalty, which is D3. The
absence has to be structural — the way `MemberSetAside` has no query method — not a rule someone
remembers. And it lands in `MemberStanding.TotalEarned`, never a parallel pot (`domain.md`: *one
balance, not two*).

**No scheduler.** The accrual is a pure function of Saturdays-since-rate-set minus settled, computed
at the query edge — the same call `CALENDAR.md` §4 already makes about recurrence: a test, never a
generator, because a home server should not need a nightly job for tomorrow to exist.

### 2. A parent home — one screen answering "what needs me"

**The gap is measurable, and it is a debt with a name on it.** `appShellState.ts` draws **nine** parent
pills and the index route lands on whichever the member may open first. There is no home.

⚠️ **[D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) created an obligation and it is
met in the wrong shell.** D15 traded away push on the explicit promise that *"the unread count has to
appear on a surface a parent already opens."* `grep` of `AppShell.tsx` for `InboxBadge`,
`CountForMember` or `UnreadNotifications`: **zero hits.** The badge exists only in `HouseShell`. A
parent who opens `/parent/payouts` to settle money cannot tell anything is waiting.

**The rule that keeps it clear of D3:** every row is **an action of the parent's, never an
observation about a person.** Money owed, unread notices, tasks due. The moment a row is *about a
child*, it is the compliance surface `NEURODIVERGENCE.md` §6.13 refuses. Write that sentence into the
file.

Almost free: three queries that already exist and are already proxied. No event, no ruling.
**Bad idea if** it becomes a dashboard — the second tile is where a chart gets proposed.

### 3. Household periods — "we are away", "it is the holidays"

`Chores/Board` computes from a weekday mask with no notion of a period, and `Routines/Anchor` has
`EtterSkolen` and `NårJegVåkner`, which are wrong every day of a nine-week sommerferie — plus
høstferie, vinterferie, jul and påske. **Roughly a quarter of the year in which the most-used surface
quietly describes a different life.**

Clears D10 (a period is a household announcement made in advance, on nobody's record) and D3 (nothing
decreases *and* nothing accumulates). ⚠️ **Closest to the line here:** a period that ends and produces
a catch-up list is the debt ledger `Board.cs` warns about with a holiday as its excuse.

One slice — `HouseholdPeriodDeclared(From, Until, Kind)` on a well-known stream, the shape
`HouseholdQuietHours` already uses in a model with no `HouseholdId`.

### 4. Estimated minutes as the default price of a chore

**[D1](../Decisions/DECIDED-D1-unlock-ladder-replaces-diminishing-returns.md)'s own stated cost, never
addressed:** *"a parent now authors the ladder by hand… parent effort is the single biggest killer of
apps in this category."* Today `Chores/Define` asks for xp and kroner as bare numbers with no anchor.
The research names the mitigation: default point value = duration in minutes, self-calibrating, so a
parent never adjudicates *"what is emptying the dishwasher worth?"*

**Sharpen it: do not store it.** A momentary input with no future reader is client state. A *stored*
estimate is one caller away from *"this should have taken ten minutes."* As a calculator in the form
it is a frontend change with zero model risk. It must never reach a child's card — a duration is a
fact about the job, but §4.12 warns that *"easy"* becomes an evaluation of the person the moment they
find it hard.

**Pairs with** the same screen totalling what the published board can pay in a week — the missing
instrument for D1's bound, *and* the evidence the ukelønn ruling needs.

### 5. A chore two people do together

Autonomy is served by D10 and D11; competence by the ladder. **Nothing in Varde serves relatedness**,
and it is the need a family app is uniquely placed to serve. The research names the safe half:
cooperative goals only, **never** a compete type.

⚠️ **Closest to the line of the five.** If the card ever shows who ticked and who did not, it is a
compliance surface with a warm name. And a household of three has few genuinely shared jobs — this
may be a feature for the year a second child arrives. Weakest of the five; do not build it before 1–4.

---

## The three already-specified things most worth building

**A. Map the iCalendar feed** — one uncalled line. `MapCalendarFeedEndpoints()` is defined and never
invoked; `Household:CalendarFeedKey` is configured and read by nobody. `CALENDAR.md` §5.1 calls
subscribe-out *"the largest reduction in typing this module can offer"*, and §5.5 is the sharper
point: the feed gives every phone reminders **for free without touching D15**, because the phone
rings from a calendar the household chose to subscribe to.

✅ **Done and verified the same day.** `MapCalendarFeedEndpoints()` is called, and the guard was
checked independently against a live Production run: no key → 404, wrong key → 404, correct key →
200 `text/calendar; charset=utf-8` carrying a well-formed `BEGIN:VCALENDAR` with real events. The
guard short-circuits before any read model, so mounting it unconfigured is inert rather than open.
⚠️ **No calendar client has ever subscribed** — every claim about Google and Apple accepting the
output is from documentation, not a device.

**B. `Chores/Describe`** — the first move, what finished looks like, and **why**.
`NEURODIVERGENCE.md` §3.2/§5.2 specify it completely: the command, the roles, `ChoreSteps.Most = 5`,
and that steps **never** gate completion. It answers two distinct barriers — *"I don't know where to
start"* and *"I didn't know what counted as finished"* — and the second is safe to state precisely
**only because Varde has no quality scoring**. It also unblocks two of the nine dead
`MemberPreferences` dimensions.
**Add the rationale field while the command is being written.** Autonomy support has four ingredients;
Varde ships three (a free refusal, choice of order, declarative phrasing). *"Providing rationale"* is
the one with no field. «Så vi kan spise sammen ved bordet.»

**C. `Kitchen/Tonight`** — `KITCHEN.md` defends an entire enum value on one sentence: *"`MakesItself`
… is the tag a tired parent filters by on a Tuesday."* The module ships four `RememberedDish` queries
and not one is that filter. **It built the answer and never asked the question.** Zero events, zero
commands: one pure function beside `Balance`, one composed view, and `/house/meals` to land on.

---

## What the parents are missing

The child surface is well covered. The parent surface **has authoring and queues and no shape**.

1. **No home** (idea 2). 2. **D15's badge is in the wrong shell.** 3. **Authoring is one-way** —
`Define`, `Complete`, `Decline`, `Retire`; no edit, reprice, rename, reschedule or duplicate, so
changing a price means retire-and-redefine and a fresh `ChoreId`. 4. **Nothing totals what the board
is worth.** 5. **The payout queue can only be discharged in coins** — `RewardSettled` carries no
settlement kind, though `RewardKind.SavingsGoal` exists and *"the blocker is frequently that nobody
has coins."* 6. **A claimed filmkveld has no follow-up** — coins get a queue, a breakdown and an undo;
the reward the design says is worth more gets one inbox line. 7. **No recurring household tasks** —
`HOUSEHOLD.md` §5.3's *"bestille dekkskift"* is retyped by hand.

⚠️ 8. **Unverified and it is the corpus's own top item.** Whether a half-filled chore or dish form
survives a navigation, a tablet sleep and a sign-out. §3.11.3 calls it *"the highest-value item in
this section and it is pure engineering"* and lists it in *"if only three things get built."*
**Nobody has checked.** Ten minutes, and it should come before anything else on this list.

---

## Three things to refuse, on the record

**Seasons.** The research pushes it hard and it is a `BACKLOG.md` row. **Refuse.** A Season Level
going 19 → 1 is a number on a child's screen going down, and D3 is *"nothing may decrease."* Every
mitigation offered is the same *shape* as the streak's, and D11 already ruled on that shape:
*"restraint cannot fix it, because the problem is structural rather than presentational."* She will
look at the number. And the three problems it was recruited to solve are gone: the treadmill died
with D1, and **the return cost is already zero** — nothing decays, expires or turns red. What
survives is not a mechanic: a quarterly moment where a parent graduates chores and publishes the next
tier. That is a reminder in an adult's calendar, and the ICS feed can carry it.

**Any parent-facing view of how a child is doing.** It will be proposed the day a parent home exists,
in good faith, as *"just so I can keep an eye on things."* A trend creates a baseline, a baseline
creates a deviation, and a deviation gets used in an argument — and during burnout a chart presents
lost *capability* as declining *effort*. A private record is still a record, and the day it is
mentioned aloud she learns the board has been reporting on her. The one allowed shape is narrow and
already carved out: a line in the **chore catalogue**, about the **chore** — «Denne har stått på tavla
i fire uker uten å bli gjort.» Never on a member's board, never with a name first, never a count.

**Notifications through the self-hoster's back door.** ntfy, Gotify, a Home Assistant webhook, a
Telegram bot, a nightly digest e-mail. **This is the refusal most likely to be routed around**,
because D15 argues against Web Push *specifically* and none of that machinery applies to
`curl -d … ntfy.sh/varde`. The reasoning does not depend on the transport: *"to a monotropic person an
interruption is not a nudge, it is the destruction of a state that costs as much to rebuild as it
cost to enter."* And the asymmetry settles it — the failure mode of pull-only is a parent forgetting
to look, which a better badge fixes; the failure mode of push is the family muting the app, which
nothing fixes and which is invisible until the app is already dead.

---

## The single one to build first

**The parent home.** The corpus's own strongest prediction points there — §8's confidence table calls
the parent-side executive-function burden *"the prediction I would most want checked against reality
in six months."* It discharges a debt D15 created and left unmet. It is almost free. And **every other
idea here needs somewhere to land**: build it first and the next five have a place; build it sixth and
you are consolidating five entry points instead.

Three rows — money owed, unread, tasks due — ordered by role then name, with the rule written into the
file: **nothing on this screen is about a child; everything on it is a thing I have not done yet.**

---

## What this research did not read

~45 of the 49 backlog records (index rows only); every other agent report; `README.draft.md`; the
implementation rules (`slice.md`, `csharp.md`, `specs.md`, `react.md`, `frontend.md`,
`localization.md`) — **so its sizing is inferred from design docs and directory shapes, not from the
conventions**; and the source beyond listings, targeted greps and four opened files.

⚠️ **D4, D5, D6, D7 and D9 could not be read at all** — index rows, no files. D7 is load-bearing for
two of the ideas above and was available only as a one-line summary.
