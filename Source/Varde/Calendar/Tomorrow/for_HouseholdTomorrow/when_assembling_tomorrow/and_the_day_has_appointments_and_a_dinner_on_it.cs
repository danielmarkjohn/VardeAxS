#if DEBUG
using Varde.Household.Periods;

namespace Varde.Calendar.Tomorrow.for_HouseholdTomorrow.when_assembling_tomorrow;

public class and_the_day_has_appointments_and_a_dinner_on_it : given.a_household_with_something_on_tomorrow
{
    void Because() =>
        Result = Assembling.Assemble(
            Tomorrow,
            period: null,
            Occurrences.OnDay(WhatIsOn(), Tomorrow),
            [Dish("Taco")]);

    [Fact] void should_be_about_tomorrow_and_not_today() => Assert.Equal(Tomorrow, Result.Date);

    [Fact] void should_carry_both_of_tomorrows_entries() => Assert.Equal(2, Result.Events.Count());

    [Fact] void should_leave_todays_appointment_where_it_is() =>
        Assert.DoesNotContain(Result.Events, occurrence => occurrence.Title.Value == "Tannlege");

    [Fact] void should_leave_the_day_after_alone() =>
        Assert.DoesNotContain(Result.Events, occurrence => occurrence.Title.Value == "Fotball");

    // All-day first, because it is context for everything under it: a planleggingsdag changes how
    // the swimming lesson at 17:00 is read. Assembling preserves Occurrences.Ordered rather than
    // sorting again, and this is the assertion that goes red if somebody re-sorts by time.
    [Fact] void should_read_the_school_day_before_the_thing_at_a_time() =>
        Assert.Equal(
            ["Planleggingsdag", "Svømming"],
            Result.Events.Select(occurrence => occurrence.Title.Value));

    [Fact] void should_say_what_is_for_dinner() =>
        Assert.Equal("Taco", Result.Meals.Single().Name.Value);

    [Fact] void should_not_claim_the_household_announced_anything() =>
        Assert.False(Result.IsPeriodInForce);

    [Fact] void should_carry_no_word_for_an_ordinary_day() =>
        Assert.Equal(PeriodName.NotSet, Result.PeriodName);
}
#endif
