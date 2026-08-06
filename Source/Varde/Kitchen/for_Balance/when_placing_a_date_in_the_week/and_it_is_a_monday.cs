#if DEBUG
namespace Varde.Kitchen.for_Balance.when_placing_a_date_in_the_week;

public class and_it_is_a_monday : Specification
{
    readonly DateOnly _monday = new(2026, 3, 9);
    DateOnly _startOfWeek;
    int _number;

    void Because()
    {
        _startOfWeek = Balance.StartOfWeek(_monday);
        _number = Balance.DayOfWeekNumber(_monday);
    }

    [Fact] void should_start_the_week_on_the_day_itself() => Assert.Equal(_monday, _startOfWeek);

    [Fact] void should_be_the_first_day_of_the_week() => Assert.Equal(1, _number);
}
#endif
