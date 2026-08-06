# Nothing notices that Thursday at 17:00 has two people in two places

🟡 **Two entries were added a fortnight apart by two adults, each of whom looked at the calendar and
saw one thing. The household finds out at 16:40.**

## What it is

A read-time observation: on this day, these occurrences overlap, and they belong to different people.
Pure arithmetic over the expansion the module already does. No new event, no new command, nothing
stored.

## Why it earns its place

Fotballtrening 17:30–19:00 at Bryne. Tannlege 17:00–17:45 at Sandnes. Two children, two places, one
car, and two adults who each entered their half correctly.

The calendar's own justification for existing is the mental load of holding a household's Tuesday in
one head. It currently discharges that load *for one entry at a time*: every surface —
`CalendarDay`, `CalendarWeek`, `UpcomingEvent`, `HouseholdAgenda` — renders a list, and a list of two
overlapping things looks exactly like a list of two things. The one inference a person actually needs
from a shared calendar, and the one they will not reliably make by eye at 22:00 on a Sunday, is
*these two cannot both happen*.

This is the failure mode that a shared calendar is supposed to be the fix for, and it is the one the
module has not yet addressed.

## What counts as a clash — the decision, not the code

The arithmetic is trivial. The product question is which overlaps are worth reporting, and getting it
wrong makes the feature noise within a week.

| Definition | Verdict |
|---|---|
| Any two timed occurrences that overlap | **No.** A birthday in the notes and a dentist do not clash if nobody has to be at the birthday. This fires most days and is ignored by the second week |
| Two occurrences that overlap and are **owned by different members** | **Yes.** That is two people in two places, which is the actual problem — and it is the one thing the model already records without asking anyone to type anything extra |
| Two occurrences an adult has to *drive to* | **No** — not because it is wrong, but because the model has no such concept and adding one is a field on every entry. Manual entry is the documented reason family calendars get abandoned ([`../design/CALENDAR.md`](../design/CALENDAR.md), opening) |

Recommend the second. `EventLocation` is a rendering hint on top of it, not part of the test: two
different places is stronger evidence than two entries, and it is free text so it can never be part of
a rule.

⚠️ **Two exclusions that are not edge cases.**

1. **An unset time is midnight.** [`../design/CALENDAR.md`](../design/CALENDAR.md) §1 states the cost
   of the no-nullable rule plainly: *"an entry starting at exactly 00:00 is indistinguishable from an
   all-day entry."* This is the first feature in the module that trips over it. An all-day `Holiday`
   or `Trip` would otherwise overlap everything and clash with the entire calendar. Exclude unset
   times from the test, explicitly, with a spec.
2. **An entry owned by nobody is not a clash.** A household entry — the bin collection, a red day —
   has `MemberId.NotSet`, and `session.Is(NotSet)` is false by design. Two entries that belong to
   nobody are not two people in two places.

## Tone: an observation, never a warning

Kitchen has already fought this fight and written the answer down.
[`../design/KITCHEN.md`](../design/KITCHEN.md) §4: *"The severities are `Observation` and
`Suggestion`. There is no `Warning`, no `Violation`, no score, no failure state. The app has never
told a family it did something wrong and this is not where it starts."*

Two entries at 17:00 is a **fact**. Rendering it as a red warning triangle, or counting how many
clashes a week had, is the escalation that rule exists to prevent — and a count of clashes is a score
of the household's planning, which [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md) refuses
outright.

Borrow Kitchen's **rule**, not its types. `ObservationKind` is about dinners and should not learn
about calendars; the shared thing is the constraint, and it belongs in the new code's `<remarks>` in
the same words.

## What it touches

| Contract | Consistent? |
|---|---|
| [`../../.ai/rules/domain.md`](../../.ai/rules/domain.md), *nothing scores the family* | Yes, provided no count is ever exposed. A day either has a clash to look at or it does not |
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) | Yes |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §1, *nothing date-dependent is projected* | Yes — computed at query time from `IHouseholdClock.Today()` and the window, never stored |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §4, no pre-generated occurrences | Yes — it reads `Occurrences.Between`, which is a bit test over a bounded window |
| [`../design/CALENDAR.md`](../design/CALENDAR.md) §5.5, no reminders and no notifications | **Untouched, and it must stay untouched.** See below |

⚠️ **This must not become a notification.** The Notifications module now exists and has a delivery
seam, which makes "tell them about the clash" cheap — and it is exactly the kind
[`../design/NOTIFICATIONS.md`](../design/NOTIFICATIONS.md) §2 rules out: *"There is deliberately **no
kind for something that did not happen**"*, and a clash is a thing that has not happened yet. A
clash found on a screen you opened is help; a clash pushed to a phone is the app telling two adults
they have organised their week badly.

## Which module and which slices

**Calendar — one pure function and one composed view.**

| Where | What |
|---|---|
| `Source/Varde/Calendar/Occurrence.cs` | `Occurrences.Clashing(IEnumerable<CalendarOccurrence>)` beside `Between`, `OnDay` and `Ordered`. Pure, no dependencies, specced without a store — the treatment `Levelling`, `UnlockLadder` and `Balance` get |
| `Calendar/Clashes/` | Composed view. `Clash(DateOnly On, IEnumerable<CalendarOccurrence> Overlapping)` over a bounded window, capped by `Horizon.MaximumDays`. Open to everyone, as every query in the module is |

Zero events, zero commands, zero projections.

**Done when:** a day carrying two timed occurrences that overlap and belong to different members
reports exactly one clash naming both; an all-day entry never produces one; two entries owned by the
same member never produce one; and back-to-back entries never produce one.

**Verify by:** `Source/Varde/Calendar/for_Clashes/when_two_things_are_on_at_once/` —
`and_they_belong_to_different_members.cs`, `and_they_belong_to_the_same_member.cs`,
`and_one_of_them_is_all_day.cs`, `and_one_of_them_belongs_to_the_household.cs`,
`and_they_are_back_to_back.cs`, `and_one_of_them_recurs_onto_that_day.cs` (the case that proves the
test runs over the *expansion*, not over the stored entries).
**Mutation:** turn the boundary comparison from strict to inclusive and `and_they_are_back_to_back`
goes red — an entry ending at 17:00 and one starting at 17:00 are a handover, not a clash.

**Size by:** one pure function at the module root, one composed-view slice, six specs.

## What would make this a bad idea

- **A busy household clashes most days, and then nobody reads it.** Tuesday genuinely has two
  children in two places and one parent doing both runs, every week, on purpose. If the household's
  real calendar produces a clash on four days out of seven, the feature is wallpaper inside a
  fortnight — the same failure [`../design/KITCHEN.md`](../design/KITCHEN.md) §4 argues against for a
  meat threshold of four. **This is checkable before writing any code**, by expanding a month of real
  entries and counting, and it should be checked first.
- **The model does not know who drives.** Two entries owned by two children clash under this
  definition whether one parent can cover both or not. The definition is a proxy for "somebody has to
  be in two places", and the thing that would make it exact — who is responsible for getting a child
  there — is a field on every entry that nobody will fill in.
- **It is one small step from a scheduling assistant.** "Move the dentist" is the obvious next
  button, and the app rearranging a household's week is a much larger promise than surfacing a fact.
