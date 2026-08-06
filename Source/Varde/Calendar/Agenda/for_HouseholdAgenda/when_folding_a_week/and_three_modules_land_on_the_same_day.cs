#if DEBUG
namespace Varde.Calendar.Agenda.for_HouseholdAgenda.when_folding_a_week;

public class and_three_modules_land_on_the_same_day : given.a_week_the_household_has_things_on
{
    AgendaDay _tuesday = null!;

    void Because()
    {
        Agenda = HouseholdAgenda.Fold(
            Monday,
            Sunday,
            Monday,
            Occurrences.Between(WhatIsOn(), Monday, Sunday),
            [Dinner(Tuesday, "Fiskegrateng"), Dinner(new DateOnly(2026, 3, 4), "Fårikål")],
            [WantedBy(Tuesday, "Bestille dekkskift"), WantedBy(new DateOnly(2026, 3, 6), "Ringe rørleggeren")]);

        _tuesday = Agenda.Days.Single(day => day.Date == Tuesday);
    }

    [Fact] void should_cover_the_whole_week() => Assert.Equal(7, Agenda.Days.Count());

    [Fact] void should_start_on_the_monday() => Assert.Equal(Monday, Agenda.From);

    [Fact] void should_end_on_the_sunday() => Assert.Equal(Sunday, Agenda.To);

    // The whole point of the surface: a household does not experience Tuesday as three lists in three
    // screens. One call, one day, all three.
    [Fact] void should_carry_the_appointment() =>
        Assert.Equal("Tannlege Emily", _tuesday.Events.Single().Title.Value);

    [Fact] void should_carry_the_dinner() => Assert.Equal("Fiskegrateng", _tuesday.Meals.Single().Name.Value);

    [Fact] void should_carry_the_task() =>
        Assert.Equal("Bestille dekkskift", _tuesday.Tasks.Single().Title.Value);

    [Fact] void should_not_call_the_day_empty() => Assert.False(_tuesday.IsEmpty());

    [Fact] void should_leave_the_other_days_holding_only_their_own() =>
        Assert.Equal("Fårikål", Agenda.Days.Single(day => day.Date == new DateOnly(2026, 3, 4)).Meals.Single().Name.Value);

    [Fact] void should_put_the_school_day_on_its_own_day() =>
        Assert.Equal(
            "Planleggingsdag",
            Agenda.Days.Single(day => day.Date == new DateOnly(2026, 3, 5)).Events.Single().Title.Value);
}
#endif
