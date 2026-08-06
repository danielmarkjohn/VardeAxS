#if DEBUG
namespace Varde.Calendar.Agenda.for_HouseholdAgenda.when_folding_a_week;

public class and_nothing_at_all_is_planned : given.a_week_the_household_has_things_on
{
    void Because() => Agenda = HouseholdAgenda.Fold(Monday, Sunday, Monday, [], [], []);

    // Every day is still returned. An empty Saturday is information — it is frequently the thing the
    // household opened the agenda to find — and a fold that omitted it would be a list, which cannot
    // show anybody a gap.
    [Fact] void should_still_return_all_seven_days() => Assert.Equal(7, Agenda.Days.Count());

    [Fact] void should_call_every_day_empty() => Assert.All(Agenda.Days, day => Assert.True(day.IsEmpty()));

    [Fact] void should_return_them_in_order() =>
        Assert.Equal(
            [.. Enumerable.Range(0, 7).Select(Monday.AddDays)],
            [.. Agenda.Days.Select(day => day.Date)]);
}
#endif
