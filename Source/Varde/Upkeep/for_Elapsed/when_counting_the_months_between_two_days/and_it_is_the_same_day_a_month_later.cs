#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_counting_the_months_between_two_days;

// The boundary the rule above turns on, from the other side.
public class and_it_is_the_same_day_a_month_later : Specification
{
    int _months;

    void Because() => _months = Elapsed.WholeMonthsBetween(
        new DateOnly(2026, 3, 15),
        new DateOnly(2026, 4, 15));

    [Fact] void should_count_the_month() => Assert.Equal(1, _months);
}
#endif
