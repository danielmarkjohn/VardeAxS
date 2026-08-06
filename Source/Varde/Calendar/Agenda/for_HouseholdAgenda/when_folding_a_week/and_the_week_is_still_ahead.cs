#if DEBUG
namespace Varde.Calendar.Agenda.for_HouseholdAgenda.when_folding_a_week;

public class and_the_week_is_still_ahead : given.a_week_the_household_has_things_on
{
    void Because() =>

        // Today is a fortnight before the week being asked about.
        Agenda = HouseholdAgenda.Fold(
            Monday,
            Sunday,
            new DateOnly(2026, 2, 16),
            [],
            [],
            [WantedBy(new DateOnly(2026, 2, 10), "Levere selvangivelsen"), WantedBy(Tuesday, "Bestille dekkskift")]);

    // Arrears are pulled forward onto today, and today is not in this window. An agenda for a future
    // week is a question about that week; stacking last month's late work on its Monday would be an
    // answer to something else, and it would be wrong by the time the week arrived.
    [Fact] void should_not_stack_arrears_on_a_week_that_has_not_started() =>
        Assert.Empty(Agenda.Days.SelectMany(day => day.Tasks.Where(task => task.IsOverdue)));

    [Fact] void should_still_carry_the_task_that_belongs_to_the_week() =>
        Assert.Equal(
            "Bestille dekkskift",
            Agenda.Days.Single(day => day.Date == Tuesday).Tasks.Single().Title.Value);

    [Fact] void should_call_no_day_today() => Assert.DoesNotContain(Agenda.Days, day => day.IsToday);
}
#endif
