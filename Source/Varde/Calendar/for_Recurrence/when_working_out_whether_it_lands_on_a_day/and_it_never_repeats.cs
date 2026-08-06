#if DEBUG
namespace Varde.Calendar.for_Recurrence.when_working_out_whether_it_lands_on_a_day;

public class and_it_never_repeats : Specification
{
    readonly DateOnly _tuesday = new(2026, 3, 3);
    readonly Recurrence _recurrence = Recurrence.Never;
    bool _onItsOwnDay;
    bool _aWeekLater;
    bool _theDayBefore;

    void Because()
    {
        _onItsOwnDay = _recurrence.OccursOn(_tuesday, _tuesday);
        _aWeekLater = _recurrence.OccursOn(_tuesday, _tuesday.AddDays(7));
        _theDayBefore = _recurrence.OccursOn(_tuesday, _tuesday.AddDays(-1));
    }

    [Fact] void should_not_count_as_repeating() => Assert.False(_recurrence.IsSet);

    [Fact] void should_land_on_the_day_it_was_typed_on() => Assert.True(_onItsOwnDay);

    [Fact] void should_not_come_round_the_following_week() => Assert.False(_aWeekLater);

    [Fact] void should_not_reach_backwards() => Assert.False(_theDayBefore);
}
#endif
