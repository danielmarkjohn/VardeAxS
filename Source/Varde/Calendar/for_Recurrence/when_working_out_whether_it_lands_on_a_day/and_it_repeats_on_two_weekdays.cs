#if DEBUG
using Varde.Chores;

namespace Varde.Calendar.for_Recurrence.when_working_out_whether_it_lands_on_a_day;

public class and_it_repeats_on_two_weekdays : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly Recurrence _twiceAWeek = new(
        Weekdays.Tuesday | Weekdays.Thursday,
        WeekInterval.EveryWeek,
        RecurrenceUntil.Forever);

    bool _thatThursday;
    bool _theFollowingTuesday;
    bool _theFollowingThursday;
    bool _aWednesday;

    void Because()
    {
        _thatThursday = _twiceAWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 5));
        _theFollowingTuesday = _twiceAWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 10));
        _theFollowingThursday = _twiceAWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 12));
        _aWednesday = _twiceAWeek.OccursOn(_tuesday, new DateOnly(2026, 3, 11));
    }

    [Fact] void should_count_as_repeating() => Assert.True(_twiceAWeek.IsSet);

    [Fact] void should_land_on_the_other_day_of_its_own_week() => Assert.True(_thatThursday);

    [Fact] void should_come_round_the_following_week() => Assert.True(_theFollowingTuesday);

    [Fact] void should_come_round_on_both_days_of_the_following_week() => Assert.True(_theFollowingThursday);

    [Fact] void should_stay_off_the_days_nobody_ticked() => Assert.False(_aWednesday);
}
#endif
