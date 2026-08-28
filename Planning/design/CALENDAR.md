# Calendar — design brief

> **Status:** design contract — everything in §1–§4 is BUILT (`Source/Varde/Calendar/`), **and so is
> the iCalendar feed**: `Program.cs:271` calls `app.MapCalendarFeedEndpoints()` unconditionally
> (§5.1, corrected 2026-08-11).
> **The React surface §5.6 was written to say was missing is now built.** Written 2026-08-06; §5.5
> and §5.6 and the `[Flags]` note in §1 re-measured against the tree on 2026-08-10 and rewritten.
> The rest of §5 is still open, and each item names the decision that blocks it.

Gamified chore boards burn out in two to twelve weeks. The reference research into this product
category is consistent about it, and it is equally consistent about what families are still using
years later: **the shared calendar and the mental-load functions.** This module is the retention
spine — the part of the app that has to still be worth opening in March 2028, long after the last
person stopped caring about experience points.

The same research names the failure point precisely, and it is not the week view. **It is manual
entry.** The best commercial product in this space wins on how little typing it demands, not on how
its grid looks. Every decision below is arranged around that: recurrence is stated on the same
command that creates the entry rather than in a second screen (§2), the recurrence model is a mask
because a mask is three taps (§4), the agenda folds three modules into one query so nothing has to be
entered twice (§3), and the iCalendar feed exists so the household types an appointment **once** and
it lands on every phone in the family with no app installed and no account (§5.1).

---

## 1. Entities and identity

One stream. Nothing else in the module owns state.

| Stream key | What its stream holds | What "the same one" means |
|---|---|---|
| `CalendarEventId` | What an entry **is** and what has happened to it — scheduled, moved, cancelled, made to repeat | One decision by the household. Booking the dentist twice makes two entries |

There is deliberately **no occurrence entity and no occurrence stream.** A weekly swimming lesson is
one `CalendarEventId` with a day mask on it, not fifty-two of anything. See §4.

### Why the entry is not keyed on a member

The obvious alternative is to append `EventScheduled` to the owning member's stream, the way
`ChoreCompleted` is appended to the doer's. It was rejected for two reasons.

An entry **outlives the question of whose it is.** It gets handed from one parent to the other when
a shift changes, and a great many entries — the family trip, a red day, the bin collection — belong
to nobody at all. Keying on a member makes the household-wide entry homeless, which would force
either a synthetic "household member" or a second stream type for the same thing.

An entry also **has a lifecycle of its own**: moved, cancelled, re-ruled. That is what an event
source is for, and it is the same call `PlanId` makes in Kitchen for the same reason.

### Concepts

| Concept | Shape | Note |
| --- | --- | --- |
| `CalendarEventId` | `EventSourceId<Guid>` | The stream key |
| `RescheduleId` | `ConceptAs<Guid>` | Identifies a move **within** the entry's history, exactly as `CompletionId` and `ItemId` do. Never a stream key |
| `EventTitle` | `ConceptAs<string>`, max 80 | Longer than a chore title: an entry routinely carries a name and a place |
| `EventNotes` | `ConceptAs<string>`, max 1000, `None` | Its own concept rather than `Planning.Note` — reusing that one would put a calendar concern in the Planning namespace and bind the two length limits together |
| `EventLocation` | `ConceptAs<string>`, max 200, `NotSet` | Free text. Travels straight through to `LOCATION` in the feed, which is what lets a phone offer directions without this app knowing what a direction is |
| `TimeOfDay` | `ConceptAs<TimeOnly>`, `NotSet` = midnight | See below |
| `RepeatDays` | `ConceptAs<int>`, `None` = 0 | The weekday mask, carried as a number. **See the trap below — this is not a stylistic choice** |
| `WeekInterval` | `ConceptAs<int>`, 1–52, `EveryWeek` / `EveryOtherWeek` | |
| `RecurrenceUntil` | `ConceptAs<DateOnly>`, `Forever` = `DateOnly.MaxValue` | |
| `EventKind` | plain enum, seven values | Not `[Flags]`: a thing is one kind of thing |

### ⚠️ A `[Flags]` enum cannot go on an event unless every combination is declared

Found the hard way here, and it is worth recording because it fails **silently on the write and
loudly on the read**, which is the worst shape a defect can have in an event store.

Chronicle serializes an enum through `Cratis.Json.EnumConverter`, and that converter reads a value
back only if it is a *declared member* of the enum. `Weekdays.Tuesday | Weekdays.Thursday` is `10`,
which nobody declared. It appends without complaint and then throws
`"Unable to convert 10 to Enum Home.Chores.Weekdays. Value is not defined"` on the way out — taking
the projection with it. Twenty-five specs went red on one cause.

So the mask travels as `RepeatDays`, an `int` concept, and `RepeatDays.Mask` gives the
`Weekdays` view back at the point of use, where nothing serializes it. An implicit conversion from
`Weekdays` keeps every call site reading naturally.

**This affected `Chores` too, and `Chores` has since been fixed.** `ChoreDefined.Schedule` was a bare
`Weekdays`, working only because `SchoolDays`, `Weekend` and `EveryDay` happen to be declared members
— so a chore set to Monday-and-Wednesday hit the same exception. It was outside this module's scope
and is recorded here because that is where the mechanism was first understood. It now carries
`ChoreSchedule`, the same `int`-concept shape as `RepeatDays`, guarded by
`Source/Varde/Chores/Catalog/for_ChoreDefinition/when_a_chore_is_defined/and_it_is_expected_on_mondays_and_wednesdays.cs`,
which uses a combination with no declared name on purpose.

⚠️ **`Kitchen` and `Routines` are still exposed.** `Kitchen.MainIngredient`, `Kitchen.Occasion` and
`Chores.Weekdays`-on-`RoutineDefined` still travel as bare flags enums. Full record and the measured
reproduction: [`../backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md`](../backlog/FLAGS-ENUMS-STILL-ON-EVENTS.md).

### Dates and times

**`DateOnly` and `TimeOnly`. Never `DateTime`, never `DateTimeOffset`, anywhere on an entry.** This
is a hard project rule and not a stylistic one: "tannlege tirsdag 14:30" is a statement about a wall
clock in one household's time zone, and the moment it becomes an instant it acquires an offset that
is wrong twice a year and a rendering that depends on which machine answered.

The unset time is `TimeOnly.MinValue` rather than a null, so no event property is ever nullable. The
cost is stated rather than hidden: **an entry starting at exactly 00:00 is indistinguishable from an
all-day entry.** Nothing a household schedules starts at midnight, and both alternatives — a nullable
on an event, or a second boolean beside the time that can disagree with it — are worse.

The single `DateTimeOffset` in the module is `DTSTAMP` in `IcsWriter.Write`. It is a protocol field
meaning "when this document was produced", required by RFC 5545, never stored and never read back.

### Nothing date-dependent is projected

"Today", "this week", "upcoming", "overdue" and "is it on right now" are **computed at query time**
from `IHouseholdClock.Today()`, every time, everywhere. A stored answer is correct for at most one
day: the clock moves at local midnight, no event is appended when it does, and the projection then
goes quietly wrong overnight and stays wrong. This is the same rule `Planning/DueDate` and
`Chores/Board` already hold, and it is why `CalendarEventDetail` has no "is it this week" field.

---

## 2. Commands and state changes

| Command | Who may | What changes |
| --- | --- | --- |
| `Events/Schedule` | Child (own only), Parent, Administrator | Opens a `CalendarEventId` stream. `EventScheduled` — title, notes, day, times, kind, place, owner **and the recurrence** |
| `Events/Reschedule` | Own entry: anyone. Somebody else's or the household's: Parent, Administrator | `EventRescheduled` on the entry's stream, carrying **the day it left as well as the day it landed on**. Rejected once cancelled |
| `Events/Cancel` | Own entry: anyone. Somebody else's or the household's: Parent, Administrator | `EventCancelled`. The entry stays in the log and drops off every surface. Rejected if already cancelled |
| `Events/Recur` | Own entry: anyone. Somebody else's or the household's: Parent, Administrator | `EventRecurrenceSet` — **replaces the whole rule at once**, never a delta. Passing `Weekdays.None` with an interval of one turns a repeat off |

Every **query** in the module is open to everyone, without exception. That is not a relaxation, it is
the feature: a shared calendar the children cannot read is a calendar that only tells the adults
anything, and the kitchen wall tablet has no idea who is standing in front of it.

### Roles: authority over a *plan*, not over a screen

`[Roles]` answers "may a Child use this command at all" — and for all four, the answer is yes.
Ownership is a **validator rule** reading `IMemberSession`, and it is what actually draws the line:

- A child may **schedule her own** entries. A ten-year-old writing down her own football training is
  the shared calendar working; making her ask a parent is the manual-entry tax that gets the app
  dropped.
- A child may **move and cancel her own** entries, and only her own.
- Somebody else's entry, and the household's — which belongs to nobody, so `session.Is(NotSet)` is
  false — needs a parent.

The line is *whose plans are being changed*, not what a child is allowed to touch. The cost of
getting it wrong is concrete: a child who cancels her sister's dentist appointment costs the
household a phone call it does not know it has to make.

### Why the recurrence is on `Schedule` and not only on `Recur`

**Decided: both.** `Schedule` states it, `Recur` changes it afterwards.

The design pressure runs one way. Making "svømming hver tirsdag" two round trips through two screens
is exactly the tax the research names as the reason family calendars get abandoned — it is the ninth
thing a household does not bother entering. `Recur` still exists, because a rule genuinely changes
when a season ends.

It has a second, mechanical dividend. Because `EventScheduled` carries the recurrence, the read model
is **complete from one event**. Had the three recurrence fields only ever been filled by a later
`EventRecurrenceSet`, every non-repeating entry in the household would carry three null concepts and
every reader would branch on them forever.

### Why a move is its own fact

**A moved entry is a change a family notices.** Somebody has already arranged a lift around Thursday.
So `EventRescheduled` carries `From` as well as `To`, and the old day is a fact a read surface can
show rather than something reconstructible only by replaying the stream and diffing it.

This is the same call `Kitchen/Move` makes about a meal plan, taken one step further: `PlanMoved`
carries only the new day, because a plan that wandered from Tuesday to Saturday inconveniences
nobody. A calendar entry that wandered inconveniences a person, and that person needs to be told.

### Cancel, never delete — and never uncancel

Cancelled rather than deleted, for the same reason a chore is retired and a reward withdrawn. Three
things depend on it: the entry stops appearing on every surface; its history survives, so "why is
there nothing on Tuesday any more" has an answer; and **the iCalendar feed can publish it as
`STATUS:CANCELLED`**, which is the only way a subscribed phone learns the appointment is off. A
deleted row tells nobody anything, and leaves the stale copy sitting on the phone.

There is deliberately **no uncancel.** A household that learns the dentist is back on schedules it
again — which is honest, because the surgery gave them a new slot, so it is a new booking. An
uncancel would be a state a member can toggle without any of it meaning anything outside this app.

`EventCancelled` carries nothing at all: not who, not when, not why. Recording who would put a name
against a decision two adults made in a corridor, and this app does not keep a record of who changed
whose plans.

---

## 3. Read surfaces and consumers

| Surface | Shape | Consumer |
| --- | --- | --- |
| `Events/Detail/` → `CalendarEventDetail` | Projected from all four events | Every surface below; the entry screen |
| `Events/Detail/` → `CalendarEventChangeLog` | Projected — root from `EventScheduled`, children from `EventRescheduled` | "The schedule changed" surfaces. `RecentlyChanged` is the Monday-morning tablet query |
| `Day/` → `CalendarDay` | **Shape-only**, composed | Today, for the household or for one member |
| `Week/` → `CalendarWeek` / `CalendarWeekDay` | **Shape-only**, composed | Monday-anchored seven-day view, deliberately shaped as a sibling of `KitchenWeek` / `KitchenDay` |
| `Upcoming/` → `UpcomingEvent` | **Shape-only**, composed | A flat "next N days" list, which is what a phone home screen wants |
| `Agenda/` → `HouseholdAgenda` / `AgendaDay` | **Shape-only**, composed **across three modules** | The payoff. See below |
| `Ics/` → `IcsWriter` | Pure text generator | The subscription feed (§5.1) |

`Occurrence.cs` at the module root holds `CalendarOccurrence` and the `Occurrences` expander. It is
pure arithmetic over a list of entries and a bounded window, with no dependencies, so it is specified
without a database — the same treatment `Levelling`, `UnlockLadder` and `Balance` get.

### `CalendarEventDetail` and `CalendarEventChangeLog` are two read models on one stream

Not a preference. `CalendarEventDetail` maps `EventRescheduled` onto **root-level** properties with
`SetFrom` (the day, the two times). A `[ChildrenFrom<EventRescheduled>]` collection alongside those
mappings is the combination that comes back **silently empty**, with nothing anywhere to explain it —
the same trap `Planning/Lists/Detail` documents and `MemberStanding` / `MemberCompletionLog` were
split for. When a projection needs both shapes of one event, it needs two read models.

### The week view mirrors the kitchen's

`CalendarWeek` / `CalendarWeekDay` deliberately take the shape of `KitchenWeek` / `KitchenDay`: the
same `From` / `To` / `Days`, the same leading `Date` on the day, the same guarantee that **all seven
days are present including empty ones**, and the same `ForWeekOf(anyDay)` contract so one pager can
drive both. They are meant to render side by side on the tablet — what is happening, and what we are
eating.

The Monday anchor comes from `Balance.StartOfWeek`, the *same function* Kitchen uses rather than a
copy of it. Sharing it is what guarantees the two views line up column for column instead of merely
agreeing today. Monday-start because that is the week a Norwegian household plans in, and because a
Sunday-start week splits Saturday and Sunday across two views — which is where most of what a family
does together happens.

Empty days are always returned. A week that omits the days nothing is on is a *list*, and a list
cannot show a household the free Thursday — which is the single most useful thing a family calendar
renders.

### `Agenda/` — the payoff, and how it stays uncoupled

A family does not experience Tuesday as three lists in three screens. A dentist appointment, a fish
gratin and a bin to put out are **one Tuesday**, and the mental load this app exists to lift is
precisely the load of holding those three in one head. `HouseholdAgenda` answers it in one call.

It folds:

| Source | Read model | Module |
| --- | --- | --- |
| Calendar entries | `CalendarEventDetail` → `CalendarOccurrence` | this one |
| Planned meals | `PlannedMeal` + `Dish` → `AgendaMeal` | Kitchen |
| Dated open tasks | `HouseholdTask` → `AgendaTask` | Planning |

**Composed read-only, never coupled by event.** Nothing here subscribes to `MealPlanned` or
`TaskAdded`, nothing writes back, and no module learns that the agenda exists — deleting
`Agenda/Agenda.cs` would leave Kitchen and Planning exactly as they are. An agenda assembled by
*projection* would put three modules' events into one read model and make every future change to any
of them a change to this one. Assembled at read time it is a view, and a view can be deleted.

Four decisions inside it:

1. **Three lists per day, not one merged list with a kind flag.** The same call `KitchenDay` makes
   about planned versus made. They answer different questions asked at different moments — "where do
   I have to be", "what are we eating", "what have I said I would do" — and merging them forces a
   lowest-common-denominator shape on three genuinely different things, at which point the agenda
   carries *less* than the three surfaces it replaced.
2. **Overdue tasks are pulled forward onto today**, including ones whose day is still inside the
   window. Nobody re-reads Tuesday on Wednesday, so a late task sitting there is exactly as invisible
   as one that scrolled off the top — and invisible-when-late is the specific failure the Planning
   module exists to prevent. An agenda must not quietly re-introduce it. They are pulled forward only
   when today is actually inside the span: an agenda for a future week is a question about that week.
3. **Undated tasks never appear.** An agenda is a statement about days and "fikse lekkasjen under
   vasken" is not one. Forcing a date onto it to get it onto this surface is exactly how a task list
   becomes a calendar nobody keeps up with — which is what Planning was built to avoid.
4. **Meals are never filtered by member**, even on a personal agenda. Dinner concerns the whole
   household by definition, and hiding Thursday's fårikål from a child would be answering a question
   nobody asked. Calendar entries and tasks *are* filtered — but a household entry and an unassigned
   task appear on **everybody's** agenda rather than nobody's, because the thing that gets dropped is
   never the one somebody owns.

Only *planned* meals, never the diary of what was actually made. An agenda is about what is ahead;
what the household ate three weeks ago is Kitchen's own question, and `KitchenWeek` already answers
it with the plan/reality split intact.

---

## 4. Recurrence — what is supported, and deliberately what is not

**A test, not a generator.** The whole model is `Recurrence(RepeatDays Days, WeekInterval EveryWeeks,
RecurrenceUntil Until)` and one function, `OccursOn(anchor, candidate)`.

### What it can say

| Pattern | How | Example |
| --- | --- | --- |
| Every week on given days | day mask, interval 1 | Svømming tirsdag og torsdag |
| Every *n* weeks on given days | day mask + interval | Annenhver uke, mandag og onsdag |
| Every *n* weeks on its own weekday | no mask, interval only | Annenhver torsdag |
| Any of the above, ending on a date | `Until` | …til skoleslutt 19. juni |
| Never | `Recurrence.Never` | The default |

Three details that are decisions rather than accidents:

- **The entry's own day always counts as an occurrence**, whatever the mask says. The day somebody
  typed does not vanish because they later ticked the wrong weekday box. This is also exactly RFC
  5545's rule for `DTSTART`, which is what lets the feed publish the *rule* and still agree with what
  the app shows.
- **The interval is counted between Mondays**, not between dates. An entry on a Friday repeating
  every other week on Monday and Friday keeps both days inside the same "on" week; counting raw days
  apart would put the Monday four days out of step with its own Friday. `WKST=MO` in the exported
  `RRULE` is the same anchor, which is what makes the app and a subscriber agree.
- **An open-ended repeat is safe** only because nothing is ever generated from it. Every surface asks
  about a window it has already bounded (`Horizon.MaximumDays` = 90), so "forever" costs a bit test
  per day in that window and not one row of storage.

### What it deliberately cannot say

**Monthly. Yearly. "The third Thursday". "The last weekday of the month". Per-occurrence
exceptions — "this Tuesday only, at 18:00".**

This is the central decision of the module and it is not a shortcut. The reference research found
**broken recurrence engines in shipping commercial calendars** — the class of defect where editing
the third occurrence of a series silently rewrites the fourth, or where a pre-generated occurrence
outlives the rule that made it. Every one of those defects is a consequence of the same choice:
materialising occurrences ahead of time.

What the mask buys, stated as properties rather than as taste:

- **Nothing to pre-generate.** "Is this on Tuesday" is a bit test.
- **Nothing to backfill.** Editing a series is *one event on one stream*, and the answer changes on
  the very next read.
- **No occurrence rows that can disagree with their parent**, because there are none.
- **No nightly job** on a home server that has to be running for tomorrow to exist.
- **A direct translation to `RRULE`.** A mask plus a whole-week interval plus an end date *is*
  `FREQ=WEEKLY;BYDAY=…;INTERVAL=n;UNTIL=…`, so a fifty-two-week fixture is one `VEVENT` and Google
  and Apple do the expansion.

Yearly is the one omission worth naming honestly: a birthday genuinely recurs annually. It is listed
in §5 rather than faked with a 52-week interval, which drifts a day or two every year and would put a
wrong date in front of a child.

---

## 5. Open — what this does NOT close

Each item names the decision that blocks it. None is a known defect; all are scope.

**5.1 — ✅ Closed. The iCalendar feed endpoints are mapped.** `Program.cs:271` calls
`app.MapCalendarFeedEndpoints()` unconditionally, and `Source/Varde/Calendar/Ics/IcsEndpoints.cs`
serves `/api/calendar/feed/household.ics` and `/api/calendar/feed/member/{memberId}.ics`, gated on a
configured shared secret and answering 404 when none is set. Off by default is what makes mounting
them safe.

⚠️ **This item read *"written but not mapped"* until 2026-08-11, and it carried a dated re-check —
*"Still true on 2026-08-10: `Program.cs` maps `MapIdentityEndpoints()` and nothing else from this
module"*.** It was already false when that line was written. It is the third dated verification note
in this corpus to fail on the same day, and the pattern is now recorded in
[`../../.ai/rules/general.md`](../../.ai/rules/general.md): **naming a method is not running it**, and
a note that names one reads as stronger evidence than a bare claim while being no fresher.

⚠️ **The stale claim had teeth, in `Source/`.** `Calendar/Ics/IcsWriter.cs` justified changing
`UidDomain` during the Varde rename *because* these endpoints were unmapped, and closed by naming its
own expiry — *"once the endpoints are mapped that window is shut."* So the tree was telling a reader
the UID domain was still safe to change at exactly the point it had stopped being so, and changing it
makes every entry arrive in every subscriber's calendar as a brand new one. Corrected in `c6875a4`.
The commit that mounted the endpoints wrote a twenty-line comment in `Program.cs` explaining itself
and left both dependent files behind. **No gate can see that: a comment has no callers.**

⚠️ **Still genuinely open, and it is the part that matters:** `../NEXT-WAVE.md` §3
records that **no calendar client has ever subscribed to this feed.** The guard is verified against a
live Production run — no key 404, wrong key 404, right key 200 `text/calendar` — but every claim
about Google and Apple *accepting the output* is from documentation, not a device. Mapped is not
consumed.

The secret deserves its own note. A subscription client is a background fetcher with no session and
no way to be given one, so it cannot carry the household cookie and the feed cannot sit behind the
ordinary role check. A shared secret in the URL is what every calendar provider actually does, and it
is honest about what it is: a bearer token in a query string, as strong as the secret and no
stronger. With none configured, the feeds are off.

**5.2 — No calendar import, and no subscribe-*in*.** The feed is export only.
*Blocked on:* what an imported entry **is**. Two shapes, and they are not interchangeable. A *copy*
(parse an `.ics`, append `EventScheduled` per `VEVENT`) is easy and immediately wrong: the school
republishes its calendar every term, and a second import either duplicates every entry or needs a
stable external key threaded onto the event — which is a new identity concept and a matching rule
about what "the same entry" means across a feed that has no obligation to keep `UID` stable. A
*subscription* (poll a URL, hold the remote calendar as a read-only overlay) is the honest shape for
the barnehage and the fotballag — the two feeds a Norwegian household actually has — but it needs a
second read model, a polling schedule the household LAN has no obvious home for, and a decision about
what happens to an overlay entry that the household then wants to cancel locally.
*The high-value half is already built.* Subscribe-out means the household types an appointment once,
on the tablet, and it appears on every phone in the family with no app installed and no account —
which is the largest reduction in typing this module can offer, and typing is the documented reason
family calendars get dropped. Import reduces typing further, but only for households whose school
publishes a feed at all.
*If it is built,* subscribe-in is the one to build: a `SubscriptionId` stream holding the URL and the
polling result, a `SubscribedEntry` read model the composed views union in beside
`CalendarEventDetail`, and no write path at all — an overlay you cannot edit is a much smaller
promise than an import you can.

**5.3 — No yearly recurrence.** A birthday recurs annually and the model cannot say so today.
*Blocked on:* whether yearly is a fourth field on `Recurrence` or a `EventKind.Birthday` special
case. The first is one more thing `OccursOn` has to branch on and one more thing the `RRULE` writer
has to emit (`FREQ=YEARLY`, which is clean). The second is free but silently wrong for "bryllupsdag"
and "17. mai". Leaning towards the first; not decided, because it wants the frontend to exist first
to know whether it is one checkbox or a mode.

**5.4 — No per-occurrence exception.** "Training is at 18:00 this Tuesday only" cannot be said; the
household moves the whole series or lives with it.
*Blocked on:* whether an exception is an *event on the entry's stream* (`OccurrenceOverridden`,
carrying the date it applies to) or a *new entry plus an EXDATE on the old one*. The first is cheap
and keeps one identity, but it makes `OccursOn` stateful — it would need the overrides in hand, which
breaks the "pure function of three fields" property that this whole module rests on. The second
matches RFC 5545 exactly and costs an `ExcludedDates` collection. **Do not resolve this by
pre-generating occurrences**; that is the failure §4 exists to avoid.

**5.5 — No reminders and no notifications.** An entry can be seen, never pushed.
*No longer blocked — it is ruled out.* This item used to say the delivery question was one *"the app
has not made anywhere"*. It has since been made:
[D15](../Decisions/DECIDED-D15-notifications-are-pull-only.md) — *"Nothing in this application ever
arrives uninvited. A notification is a fact waiting on a screen you chose to open."* So the entry
below stands as a specification rather than a gap: a calendar reminder that pushes is a thing this
app does not build. The tone argument this item already made is the same one D15 turned into a
ruling — a nudge that arrives uninvited is held to a much higher bar than one found on a screen you
opened ([`UX.md`](UX.md) §6.5). And the iCalendar feed gives the household reminders **for free** on
any phone that subscribes, which remains the best argument for doing nothing here.

**5.6 — ✅ Closed. The frontend is built.** This item used to read *"No frontend. No `.tsx` was
written … the React surfaces do not exist"*, and it was true when it was written. The correction is
recorded rather than deleted, because the claim was cited elsewhere while it was stale.

| Surface | Files | Route |
| --- | --- | --- |
| The agenda | `Source/Varde/Calendar/Agenda/AgendaPage.tsx`, `AgendaView.tsx` | `/house/today` — the landing |
| The week | `Source/Varde/Calendar/Week/CalendarWeekPage.tsx`, `CalendarWeekView.tsx` | `/house/calendar` |
| One entry | `Source/Varde/Calendar/Events/Detail/EventDetailPage.tsx`, `EventDetailView.tsx` | `/house/calendar/:eventId` |
| The next N days | `Source/Varde/Calendar/Upcoming/UpcomingPage.tsx`, `UpcomingPanel.tsx` | `/house/upcoming` |
| Scheduling | `Source/Varde/Calendar/Events/Schedule/ScheduleEventSheet.tsx` | a sheet, per D13 |
| Rescheduling, recurrence, cancelling | `Source/Varde/Calendar/Events/Detail/EventDetailPage.tsx`, with `Reschedule` and `Recur` as their own sheets | ⚠️ This row said all three lived in `ScheduleEventSheet.tsx`. Cancel was on the detail page and rescheduling was **nowhere at all** — `Reschedule` and `Recur` were built, specced and proxied with no caller for months. Each sheet opens holding what the entry already says, which is correctness rather than convenience: `Reschedule` carries both times, so a blank form would silently turn a timed entry into an all-day one, and `Recur` replaces the whole rule rather than merging it |

Shared row rendering is `Source/Varde/Calendar/EventRow.tsx`; state modules are `calendarState.ts`,
`calendarText.ts` and one per page. Strings: `Source/Varde/Locales/en/calendar.ts` and
`Locales/no/calendar.ts`.

The blocker it named was answered by
[D13](../Decisions/DECIDED-D13-a-second-shell-for-the-shared-household.md), and answered *"beside"*
rather than *"replaces"* — the agenda is the landing screen, and the week and upcoming views sit next
to it as nav pills. **This module deliberately has no parent screen**: scheduling is open to Child,
Parent and Administrator, so the controls live in a sheet on `/house/calendar` and the server refuses
what it should.

**5.7 — Nothing spans more than one day.** A `Trip` to the hytta from Friday to Sunday is entered as
one all-day entry on the Friday, or as three.
*Blocked on:* whether a multi-day entry is a second date on the entry (`EndsOn`, which touches every
composed view's "does it land on this day" test and every `AgendaDay` bucket) or a recurrence over
the span (which is free, and which is what the day mask already does — `Weekdays.EveryDay` with an
`Until`). The second is nearly right today and worth trying before the first is built.

**5.8 — Locations are free text.** No map, no travel time, no "leave by".
*Blocked on:* nothing the household has asked for. Listed because `LOCATION` in the exported feed
already gives a phone everything it needs to offer directions, which is the version of this feature
worth having and it costs nothing.

**5.9 — The agenda does not fold in chores.** `Chores/Board` is a per-member, per-day surface and it
would fit.
*Blocked on:* whether the agenda is the *adult* mental-load view or the family view. Chores carry
experience, rewards and locks — the whole progression economy — and folding them in either drags that
economy onto a surface built to be free of it, or shows them stripped of it and makes the board
inconsistent with itself. `Planning/Tasks` was deliberately kept out of the points economy for
exactly this reason; the agenda should not be where the two get re-merged by accident.
