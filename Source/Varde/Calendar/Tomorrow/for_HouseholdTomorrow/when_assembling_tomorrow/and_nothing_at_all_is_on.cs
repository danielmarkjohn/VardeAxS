#if DEBUG
namespace Varde.Calendar.Tomorrow.for_HouseholdTomorrow.when_assembling_tomorrow;

/// <summary>
/// A quiet tomorrow is still a tomorrow, and it is still returned.
/// </summary>
/// <remarks>
/// The empty answer has to be a real answer rather than a refusal, because "ingenting" is frequently
/// the thing somebody opened this to find out — and because a surface that answered "no such day"
/// would be indistinguishable, to every reader, from one that failed to load.
/// </remarks>
public class and_nothing_at_all_is_on : given.a_household_with_something_on_tomorrow
{
    void Because() => Result = Assembling.Assemble(Tomorrow, period: null, [], []);

    [Fact] void should_still_answer_for_the_day() => Assert.Equal(Tomorrow, Result.Date);

    [Fact] void should_have_nothing_on_the_calendar() => Assert.Empty(Result.Events);

    [Fact] void should_have_nothing_planned_to_eat() => Assert.Empty(Result.Meals);

    // Empty rather than null, in both collections. A null here would arrive in the browser through a
    // proxy whose defaultValue is `{}`, so "did not answer" and "answered with nothing" would be one
    // value — and the screen could no longer tell an outage from a quiet Tuesday.
    [Fact] void should_answer_with_empty_rather_than_nothing_at_all() =>
        Assert.NotNull(Result.Events);

    [Fact] void should_answer_with_an_empty_menu_rather_than_nothing_at_all() =>
        Assert.NotNull(Result.Meals);

    [Fact] void should_not_claim_the_household_announced_anything() =>
        Assert.False(Result.IsPeriodInForce);
}
#endif
