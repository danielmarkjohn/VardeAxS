#if DEBUG
namespace Varde.Calendar.Agenda.for_HouseholdAgenda.when_folding_a_week;

public class and_a_task_was_wanted_before_the_week_started : given.a_week_the_household_has_things_on
{
    static readonly DateOnly _wednesday = new(2026, 3, 4);
    AgendaDay _today = null!;

    void Because()
    {
        // Today is the Wednesday, so the week is half over and two tasks are already late.
        Agenda = HouseholdAgenda.Fold(
            Monday,
            Sunday,
            _wednesday,
            [],
            [],
            [
                WantedBy(new DateOnly(2026, 2, 20), "Levere selvangivelsen"),
                WantedBy(Tuesday, "Bestille dekkskift"),
                WantedBy(new DateOnly(2026, 3, 6), "Ringe rørleggeren")
            ]);

        _today = Agenda.Days.Single(day => day.Date == _wednesday);
    }

    // Both arrears land on today rather than staying on days that have scrolled past. A task that was
    // due last month would otherwise fall off the top of the week and become invisible at exactly the
    // moment it matters most — which is the failure the Planning module exists to prevent, and an
    // agenda must not quietly re-introduce it.
    [Fact] void should_pull_both_late_tasks_onto_today() => Assert.Equal(2, _today.Tasks.Count());

    [Fact] void should_mark_them_overdue() => Assert.All(_today.Tasks, task => Assert.True(task.IsOverdue));

    [Fact] void should_put_the_longest_overdue_first() =>
        Assert.Equal("Levere selvangivelsen", _today.Tasks.First().Title.Value);

    [Fact] void should_leave_the_day_the_late_one_was_wanted_by_empty() =>
        Assert.Empty(Agenda.Days.Single(day => day.Date == Tuesday).Tasks);

    [Fact] void should_leave_the_task_that_is_still_ahead_where_it_belongs() =>
        Assert.Equal(
            "Ringe rørleggeren",
            Agenda.Days.Single(day => day.Date == new DateOnly(2026, 3, 6)).Tasks.Single().Title.Value);

    [Fact] void should_not_mark_the_one_that_is_still_ahead_overdue() =>
        Assert.False(Agenda.Days.Single(day => day.Date == new DateOnly(2026, 3, 6)).Tasks.Single().IsOverdue);

    [Fact] void should_say_which_day_is_today() =>
        Assert.Equal(_wednesday, Agenda.Days.Single(day => day.IsToday).Date);
}
#endif
