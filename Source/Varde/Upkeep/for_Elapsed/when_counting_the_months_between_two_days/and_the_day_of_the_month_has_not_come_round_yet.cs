#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_counting_the_months_between_two_days;

// A part-month does not count. The rounding is downwards on purpose: this number decides whether
// something is surfaced, and rounding up would surface it early and repeatedly.
public class and_the_day_of_the_month_has_not_come_round_yet : Specification
{
    int _months;

    void Because() => _months = Elapsed.WholeMonthsBetween(
        new DateOnly(2026, 3, 15),
        new DateOnly(2026, 4, 14));

    [Fact] void should_not_count_the_month_that_is_still_part_served() => Assert.Equal(0, _months);
}
#endif
