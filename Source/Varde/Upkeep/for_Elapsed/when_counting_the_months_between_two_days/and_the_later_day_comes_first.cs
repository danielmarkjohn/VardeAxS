#if DEBUG
namespace Varde.Upkeep.for_Elapsed.when_counting_the_months_between_two_days;

// Data nobody meant — a mistyped last-doing sitting in the future. The honest answer is "no time at
// all", never a negative, which would read as a countdown anywhere downstream that rendered it.
public class and_the_later_day_comes_first : Specification
{
    int _months;

    void Because() => _months = Elapsed.WholeMonthsBetween(
        new DateOnly(2026, 8, 11),
        new DateOnly(2026, 2, 11));

    [Fact] void should_answer_no_time_at_all_rather_than_a_negative() => Assert.Equal(0, _months);
}
#endif
