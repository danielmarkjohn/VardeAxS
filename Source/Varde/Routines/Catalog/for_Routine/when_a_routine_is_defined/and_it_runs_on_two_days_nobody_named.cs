#if DEBUG
using Varde.Chores;
using Varde.Routines.Define;

namespace Varde.Routines.Catalog.for_Routine.when_a_routine_is_defined;

// The regression guard for the flags-enum serialization trap, and the reason RoutineDays is an int
// concept rather than the Weekdays enum. A swimming morning on Tuesdays and Thursdays is an ordinary
// routine, and Tuesday | Thursday is 10 — a combination nobody named in Weekdays. With the bare enum
// on the event this spec threw
// "Unable to convert \"10\" to Enum \"Varde.Chores.Weekdays\". Value is not defined."
// out of the projection, from an event that had written without complaint.
//
// Deliberately a pair with no name of its own, and it must stay that way — SchoolDays, Weekend and
// EveryDay are declared members and would pass whether the mask were a concept or an enum, so a spec
// using one of those proves nothing, and every other spec in this folder uses one. Anyone tempted to
// "simplify" RoutineDays back to Weekdays should watch this file go red first.
public class and_it_runs_on_two_days_nobody_named : Specification
{
    readonly RoutineId _swimmingMorning = RoutineId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<Routine> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_swimmingMorning)
            .Events(new RoutineDefined(
                "Svømmemorgen",
                Anchor.EtterFrokost,
                _emily,
                Weekdays.Tuesday | Weekdays.Thursday));

    [Fact] void should_come_back_out_of_the_log_at_all() => Assert.NotNull(_scenario.Instance);

    [Fact] void should_keep_both_of_the_days_that_were_picked() =>
        Assert.Equal(Weekdays.Tuesday | Weekdays.Thursday, _scenario.Instance!.Days.Mask);

    [Fact] void should_be_part_of_a_tuesday() =>
        Assert.True(_scenario.Instance!.RunsOn(new DateOnly(2026, 8, 4)));

    [Fact] void should_be_part_of_a_thursday() =>
        Assert.True(_scenario.Instance!.RunsOn(new DateOnly(2026, 8, 6)));

    [Fact] void should_leave_wednesday_morning_alone() =>
        Assert.False(_scenario.Instance!.RunsOn(new DateOnly(2026, 8, 5)));
}
#endif
