#if DEBUG
using Varde.Household.Periods;

namespace Varde.Calendar.Tomorrow.for_HouseholdTomorrow.when_assembling_tomorrow;

/// <summary>
/// The day the household is not at home is the day it most needs the 08:15.
/// </summary>
/// <remarks>
/// ⚠️ <b>This is the spec that goes red when somebody teaches this surface to empty a day.</b> The
/// move is a tempting one, because it is what <c>BoardEntry.ForMember</c> and
/// <c>StepRevelation.ForDay</c> both do with a <see cref="PeriodKind.Borte"/> — and they are right to,
/// because there is nothing to do in a house nobody is standing in.
/// <para>
/// This surface asserts something else: what the day <i>is</i>. A household leaving for the cabin
/// still has a flight at 08:15 and still packed a dinner for the road, and both are facts somebody
/// typed about that date. Emptying them would also make this the second implementation of a day —
/// <c>Gathering.Compose</c> and <c>Folding.Compose</c> deliberately never read the register, so
/// <c>/house/calendar</c> would go on showing an entry that <c>/house/tomorrow</c> had decided did not
/// exist, in front of a child who can open both.
/// </para>
/// </remarks>
public class and_the_household_is_away : given.a_household_with_something_on_tomorrow
{
    void Because() =>
        Result = Assembling.Assemble(
            Tomorrow,
            Announced("Hytta", PeriodKind.Borte),
            Occurrences.OnDay(WhatIsOn(), Tomorrow),
            [Dish("Pølser")]);

    [Fact] void should_say_the_household_has_announced_something() =>
        Assert.True(Result.IsPeriodInForce);

    [Fact] void should_use_the_familys_own_word_rather_than_the_kind() =>
        Assert.Equal("Hytta", Result.PeriodName.Value);

    [Fact] void should_still_carry_what_is_on_the_calendar() => Assert.Equal(2, Result.Events.Count());

    [Fact] void should_still_say_what_is_planned_to_eat() =>
        Assert.Equal("Pølser", Result.Meals.Single().Name.Value);
}
#endif
