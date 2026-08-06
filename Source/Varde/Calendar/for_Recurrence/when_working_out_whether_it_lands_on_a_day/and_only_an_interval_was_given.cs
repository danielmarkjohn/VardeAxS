#if DEBUG
using Varde.Chores;

namespace Varde.Calendar.for_Recurrence.when_working_out_whether_it_lands_on_a_day;

public class and_only_an_interval_was_given : Specification
{
    readonly DateOnly _thursday = new(2026, 3, 5);
    readonly Recurrence _everyOtherThursday = new(
        Weekdays.None,
        WeekInterval.EveryOtherWeek,
        RecurrenceUntil.Forever);

    Weekdays _daysItLandsOn;
    bool _theNextThursday;
    bool _theThursdayAfterThat;
    bool _aTuesday;

    void Because()
    {
        _daysItLandsOn = _everyOtherThursday.DaysFrom(_thursday);
        _theNextThursday = _everyOtherThursday.OccursOn(_thursday, new DateOnly(2026, 3, 12));
        _theThursdayAfterThat = _everyOtherThursday.OccursOn(_thursday, new DateOnly(2026, 3, 19));
        _aTuesday = _everyOtherThursday.OccursOn(_thursday, new DateOnly(2026, 3, 17));
    }

    // "Annenhver torsdag" is one number, not a number plus a Thursday box that restates the date
    // already typed — and a box that restates it is a box somebody can tick wrong.
    [Fact] void should_follow_the_weekday_of_the_day_it_was_typed_on() =>
        Assert.Equal(Weekdays.Thursday, _daysItLandsOn);

    [Fact] void should_count_as_repeating() => Assert.True(_everyOtherThursday.IsSet);

    [Fact] void should_skip_the_thursday_of_the_following_week() => Assert.False(_theNextThursday);

    [Fact] void should_come_back_the_week_after_that() => Assert.True(_theThursdayAfterThat);

    [Fact] void should_stay_off_other_weekdays() => Assert.False(_aTuesday);
}
#endif
