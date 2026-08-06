#if DEBUG
using Varde.Chores;

namespace Varde.Calendar.for_Recurrence.when_working_out_whether_it_lands_on_a_day;

public class and_the_mask_leaves_out_its_own_weekday : Specification
{
    readonly DateOnly _monday = new(2026, 3, 2);
    readonly Recurrence _tuesdaysOnly = new(
        Weekdays.Tuesday,
        WeekInterval.EveryWeek,
        RecurrenceUntil.Forever);

    bool _theMondayItWasTypedOn;
    bool _theTuesdayAfterIt;

    void Because()
    {
        _theMondayItWasTypedOn = _tuesdaysOnly.OccursOn(_monday, _monday);
        _theTuesdayAfterIt = _tuesdaysOnly.OccursOn(_monday, new DateOnly(2026, 3, 3));
    }

    // The day somebody typed does not vanish because they later ticked the wrong weekday box. This
    // is also exactly RFC 5545's rule for DTSTART, which is what lets the iCalendar feed publish the
    // rule rather than the expansion and still agree with what the app shows.
    [Fact] void should_keep_the_day_it_was_typed_on() => Assert.True(_theMondayItWasTypedOn);

    [Fact] void should_also_land_on_the_masked_day() => Assert.True(_theTuesdayAfterIt);
}
#endif
