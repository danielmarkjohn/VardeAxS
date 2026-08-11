#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_counting_the_months_between_two_days;

// Across a year boundary, because the year term is the half of the arithmetic that a day-count
// implementation would get right and a naive month-subtraction would get wrong.
public class and_half_a_year_has_gone_by_across_a_new_year : Specification
{
    int _months;

    void Because() => _months = Elapsed.WholeMonthsBetween(
        new DateOnly(2025, 10, 3),
        new DateOnly(2026, 4, 3));

    [Fact] void should_count_six_months() => Assert.Equal(6, _months);
}
#endif
