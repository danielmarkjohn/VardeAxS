#if DEBUG
using Varde.Household.Periods;

namespace Varde.Calendar.Tomorrow.for_HouseholdTomorrow.when_assembling_tomorrow;

/// <summary>
/// A holiday at home is a word on the day, and nothing else.
/// </summary>
/// <remarks>
/// The two kinds are told apart everywhere else in the app — <c>Periods.EmptiesTheDay</c> is true for
/// <see cref="PeriodKind.Borte"/> alone, and <c>Periods.SuppressesAfterSchool</c> for both — and this
/// surface deliberately tells them apart nowhere. It carries neither flag, so there is nothing for a
/// reader to branch on and no way for the two to come out differently. Kept beside
/// <c>and_the_household_is_away</c> so the pair reads as the decision it is rather than as an
/// oversight in one of them.
/// </remarks>
public class and_it_is_a_holiday_the_household_is_spending_at_home
    : given.a_household_with_something_on_tomorrow
{
    void Because() =>
        Result = Assembling.Assemble(
            Tomorrow,
            Announced("Påske", PeriodKind.Ferie),
            Occurrences.OnDay(WhatIsOn(), Tomorrow),
            [Dish("Fårikål")]);

    [Fact] void should_say_the_household_has_announced_something() =>
        Assert.True(Result.IsPeriodInForce);

    [Fact] void should_use_the_familys_own_word() => Assert.Equal("Påske", Result.PeriodName.Value);

    [Fact] void should_still_carry_what_is_on_the_calendar() => Assert.Equal(2, Result.Events.Count());

    [Fact] void should_still_say_what_is_planned_to_eat() =>
        Assert.Equal("Fårikål", Result.Meals.Single().Name.Value);
}
#endif
