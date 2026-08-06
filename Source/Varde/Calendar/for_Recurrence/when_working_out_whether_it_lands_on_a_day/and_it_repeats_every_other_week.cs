#if DEBUG
using Varde.Chores;

namespace Varde.Calendar.for_Recurrence.when_working_out_whether_it_lands_on_a_day;

public class and_it_repeats_every_other_week : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly Recurrence _everyOtherWeek = new(
        Weekdays.Tuesday | Weekdays.Thursday,
        WeekInterval.EveryOtherWeek,
        RecurrenceUntil.Forever);

    bool _theThursdayOfItsOwnWeek;
    bool _theNextWeeksTuesday;
    bool _theNextWeeksThursday;
    bool _theWeekAfterThatsTuesday;
    bool _theWeekAfterThatsThursday;

    void Because()
    {
        _theThursdayOfItsOwnWeek = _everyOtherWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 5));
        _theNextWeeksTuesday = _everyOtherWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 10));
        _theNextWeeksThursday = _everyOtherWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 12));
        _theWeekAfterThatsTuesday = _everyOtherWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 17));
        _theWeekAfterThatsThursday = _everyOtherWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 19));
    }

    // Both days of the entry's own week are on, which is the whole reason the interval is counted
    // between Mondays rather than between dates. Counting raw days apart would put the Thursday two
    // days out of step with the Tuesday it belongs to and switch it off.
    [Fact] void should_land_on_the_other_day_of_its_own_week() => Assert.True(_theThursdayOfItsOwnWeek);

    [Fact] void should_skip_the_next_weeks_tuesday() => Assert.False(_theNextWeeksTuesday);

    [Fact] void should_skip_the_next_weeks_thursday() => Assert.False(_theNextWeeksThursday);

    [Fact] void should_come_back_the_week_after_that() => Assert.True(_theWeekAfterThatsTuesday);

    [Fact] void should_come_back_on_both_days_the_week_after_that() => Assert.True(_theWeekAfterThatsThursday);
}
#endif
