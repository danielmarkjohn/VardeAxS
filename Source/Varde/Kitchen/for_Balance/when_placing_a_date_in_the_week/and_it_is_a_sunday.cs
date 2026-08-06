#if DEBUG
namespace Varde.Kitchen.for_Balance.when_placing_a_date_in_the_week;

// A Sunday-start week would put Saturday and Sunday in different weeks, which is where most of the
// cooking happens.
public class and_it_is_a_sunday : Specification
{
    readonly DateOnly _sunday = new(2026, 3, 15);
    DateOnly _startOfWeek;
    int _number;

    void Because()
    {
        _startOfWeek = Balance.StartOfWeek(_sunday);
        _number = Balance.DayOfWeekNumber(_sunday);
    }

    [Fact] void should_start_the_week_on_the_monday_six_days_before() =>
        Assert.Equal(new DateOnly(2026, 3, 9), _startOfWeek);

    [Fact] void should_be_the_last_day_of_the_week() => Assert.Equal(7, _number);
}
#endif
