# The calendar can say what is on today; it cannot say what is next

🟠 **Every calendar surface returns a list of a day. A seven-year-old at the tablet is asking a
different question — which one is the next one — and the backend cannot answer it, because
`IHouseholdClock` knows what day it is and nothing knows what time it is.**

## What it is

Three things, in order of how load-bearing they are:

1. **A notion of *now*.** `IHouseholdClock` gains a household-local time of day, so any query can ask
   what has already happened today and what has not.
2. **A "next" answer**, not a list. One occurrence, the one after now, with the ones already past
   marked as past rather than mixed in with them.
3. **A single answer to "is today different"** for the calendar, the way
   [`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §5.4 gives one for the chore board.

## The verified finding

[`../design/CALENDAR.md`](../design/CALENDAR.md) §1 states:

> "Today", "this week", "upcoming", "overdue" and **"is it on right now"** are **computed at query
> time** from `IHouseholdClock.Today()`, every time, everywhere.

The interface is three lines:

```csharp
public interface IHouseholdClock
{
    DateOnly Today();
}
```
— `Source/Varde/Identity/HouseholdClock.cs:12`

**"Is it on right now" cannot be computed from a `DateOnly`.** The rest of the sentence is correct
and the rule behind it is right; that one clause describes a capability the module does not have.
Confirmed by search: the only `TimeProvider` uses in the serving tree are the sign-in lockout, the
notification dispatcher, and `DTSTAMP` in the iCalendar feed — which
[`../design/CALENDAR.md`](../design/CALENDAR.md) §1 already documents as *"a protocol field […] never
stored and never read back."* No query surface in `Calendar/` reads a clock time at all.

[`../design/NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §6 spotted the same shape from the other
side and wrote it down precisely: *"`IHouseholdClock` answers 'what is today', which is a different
question from 'which day was this instant'."* Both gaps are the same missing method.

## Why it earns its place

Morning, wall tablet, seven years old, not yet a fluent reader of a clock face. She gets:

```
tirsdag 12. august
  14:30  Tannlege — Bryne tannklinikk
  17:30  Svømming
```

Two rows of times, in a font she can read and a unit she cannot. The question she came with is *is
swimming today, and is it before or after dinner* — and the app holds the answer to the second half
(`PlannedMeal` knows there is a dinner) and refuses to make the connection.

[`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.4 has already argued this for the
chore board, and calls it *"the strongest single empirical endorsement of an existing Varde decision
in this document"*: event-based cues («etter frokost») land where time-based cues («kl. 08:15») do
not, citing Landsiedel et al. (2017) under that document's **[PR]** tag. **This record does not
re-verify that citation** — it inherits it from a brief that states its own evidence standard, and
whoever builds this should read §1.1 rather than trusting this paragraph.

The consequence for *this* module is stark and nobody has written it down yet: **the chore board was
built out of anchors and the calendar was built entirely out of clock times.** That is not an
oversight — an appointment genuinely is at 14:30, and «tannlege etter frokost» cannot be given to a
dentist. But it means the one surface a child reads most is made of the cue type the household's own
design brief says works least well for her, and nothing bridges the two.

The bridge does not require changing the model. The dentist stays at 14:30. What is missing is that
nothing can say *which of these has already happened*, *which is next*, and *whether it is before or
after dinner* — and the first two of those are blocked on a clock, not on a design decision.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §1, *nothing date-dependent is projected* | Yes, and it extends it: nothing **time**-dependent may be projected either. "Next" is correct for minutes, which is a stronger version of the same argument |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §1, `DateOnly`/`TimeOnly` only | Yes. The clock returns a `TimeOnly` in the household's zone. No `DateTime` reaches an event, a read model or a query result |
| [`../../.ai/rules/csharp.md`](../../.ai/rules/csharp.md), *today comes from `IHouseholdClock`* | Yes, and it is why the method belongs there rather than in a `TimeProvider` injected per query — a spec must be able to pin the time as it already pins the date |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §5.5, no reminders | Yes. Knowing what is next is not the same as saying so unprompted, and the second is refused for good reasons — see below |
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) | Untouched. Nothing counted, nothing graded, nothing compared |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) | Yes — a past occurrence is shown as past, never as missed |

⚠️ **The reducer rule stays.** [`../design/NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §6 records
why a reducer must not read configuration: *"replaying the same history under a changed setting would
produce a different past."* A time-of-day clock is for **queries only**. It must never reach a
reducer, a projection or a `Handle()`.

⚠️ **"Next" must not be pushed.** [`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.4
resolves this and the resolution is unusually well argued: forewarning is the parent's job, not the
app's, because *"an unsolicited interruption to a monotropic person **is** the transition cost, paid
early and twice."* A tablet that announces «2 minutter til svømming» has added a transition rather
than softened one. This feature answers a screen somebody opened, and that is all it does.

## Which module and which slices

**Identity — one interface change.** `IHouseholdClock` gains `TimeOnly TimeOfDay()` (or a single
method returning both, so the date and the time cannot be read a millisecond apart across midnight —
which is the bug that would be found in December and never reproduced). The existing implementation
already converts through the configured zone and already falls back to UTC on a misconfiguration.

**Calendar — one composed view, one pure function.**

| Where | What |
|---|---|
| `Source/Varde/Calendar/Occurrence.cs` | `Occurrences.NextAfter(occurrences, time)` beside `Ordered`. Pure, no store |
| `Calendar/Day/` | `CalendarDay` gains `Next` and marks each occurrence as past or not. Computed, never stored — the same rule the module already holds |
| `Calendar/Day/` | An `IsDifferentToday` answer: today carries a `Holiday`, or a `Trip`, or an entry that `CalendarEventChangeLog.RecentlyChanged` says moved. **Three parts, and the third does the work** — [`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.5: what changed, why, and *what is unchanged* |

Zero events, zero commands, zero projections.

**Already specified elsewhere, and not re-filed here:** the analogue duration disc
([`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.4), `TimeDisplay` per member
(§3.4), and the chore board's own «i dag er annerledes» banner (§5.4). This record is the calendar's
share of the same problem, and the clock method is the dependency all of them turn out to share.

**Done when:** a query answers which occurrence is next at a given household time, marks the earlier
ones as already past, and says whether today is different from an ordinary one — with the time
pinnable in a spec.

**Verify by:** `Source/Varde/Calendar/for_Occurrences/when_working_out_what_is_next/` —
`and_the_day_has_not_started.cs`, `and_one_thing_is_already_over.cs`,
`and_it_is_between_two_things.cs`, `and_everything_is_over.cs` (which must return *nothing*, never
the last one again), `and_one_of_them_is_all_day.cs` — the midnight sentinel again, which must not be
"the first thing today" for every day that has one.
Plus `Source/Varde/Identity/for_HouseholdClock/when_asking_what_time_it_is/and_the_zone_is_configured.cs`
with a fake `TimeProvider`.
**Mutation:** compare against `Today()` alone instead of the time and `and_it_is_between_two_things`
goes red.

**Size by:** one changed interface and implementation in `Identity/`, one pure function beside
`Occurrences`, one changed composed view (`Calendar/Day`), seven specs. No events, no commands, no
projections.

⚠️ Adding a method to `IHouseholdClock` touches `Identity/`, which is a module every other one
depends on. Every existing fake clock in `given/` and the spec tree has to implement it. That is
mechanical, and it is the largest single cost in this record.

## What would make this a bad idea

- **The child may not be the calendar's user at all.** This whole module is documented as the
  *adults'* retention spine, and the seven-year-old's surface is the chore board, which already has
  anchors. If she never opens the calendar, "next" is a nicety for adults who can read a clock, and
  the clock method is the only part worth building. **This is answerable by asking, and should be
  asked before any of it is built.**
- **A clock in the backend invites a clock everywhere.** The reason `IHouseholdClock` exposes only
  `Today()` may well be discipline rather than omission: a date is stable for a day, and a time is
  stable for nothing, so every consumer of it produces answers that cannot be cached, cannot be
  compared between two calls, and are hard to spec. Whoever adds the method should look for the
  argument that kept it out, because it might be a good one that simply was not written down.
- **"What is next" is a countdown, one rendering away.** A number ticking down towards svømming is
  precisely the time-based cue the evidence says does not work, wearing the clothes of the fix — and
  on a shared kitchen display it is also an ambient source of pressure nobody chose. If this ships as
  a timer, it made things worse.
