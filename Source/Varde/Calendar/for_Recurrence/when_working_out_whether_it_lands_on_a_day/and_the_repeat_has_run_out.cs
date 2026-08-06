#if DEBUG
using Varde.Chores;

namespace Varde.Calendar.for_Recurrence.when_working_out_whether_it_lands_on_a_day;

public class and_the_repeat_has_run_out : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly Recurrence _untilTheSeventeenth = new(
        Weekdays.Tuesday,
        WeekInterval.EveryWeek,
        new RecurrenceUntil(new DateOnly(2026, 3, 17)));

    bool _theLastDayItCovers;
    bool _theTuesdayAfterThat;
    bool _itsOwnDay;

    void Because()
    {
        _theLastDayItCovers = _untilTheSeventeenth.OccursOn(_tuesday, new DateOnly(2026, 3, 17));
        _theTuesdayAfterThat = _untilTheSeventeenth.OccursOn(_tuesday, new DateOnly(2026, 3, 24));
        _itsOwnDay = _untilTheSeventeenth.OccursOn(_tuesday, _tuesday);
    }

    [Fact] void should_include_the_end_date_itself() => Assert.True(_theLastDayItCovers);

    [Fact] void should_stop_after_it() => Assert.False(_theTuesdayAfterThat);

    // The entry's own day is checked before the end date, so an end date somehow set before it
    // cannot erase the entry itself — the appointment still happened on the day somebody typed.
    [Fact] void should_still_land_on_the_day_it_was_typed_on() => Assert.True(_itsOwnDay);
}
#endif
