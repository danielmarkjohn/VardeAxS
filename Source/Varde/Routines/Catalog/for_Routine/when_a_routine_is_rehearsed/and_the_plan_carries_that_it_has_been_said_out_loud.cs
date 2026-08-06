#if DEBUG
using Varde.Chores;
using Varde.Routines.AddStep;
using Varde.Routines.Define;
using Varde.Routines.Rehearsal;

namespace Varde.Routines.Catalog.for_Routine.when_a_routine_is_rehearsed;

// A threshold, not a counter. The evidence is about at-least-once; a count would invite a screen
// that asks for more, and this app does not ask for more.
public class and_the_plan_carries_that_it_has_been_said_out_loud : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<Routine> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_morning)
            .Events(
                new RoutineDefined("Morgenrutinen", Anchor.EtterFrokost, _emily, Weekdays.SchoolDays),
                new StepAddedToRoutine(
                    StepId.New(),
                    "Når jeg er ferdig med frokost,",
                    "så setter jeg tallerkenen i oppvaskmaskinen.",
                    ChoreId.NotSet,
                    0),
                new RoutineRehearsed(_emily, new DateOnly(2026, 3, 14)));

    [Fact] void should_say_the_plan_has_been_rehearsed() => Assert.True(_scenario.Instance!.HasBeenRehearsed);

    [Fact] void should_leave_the_steps_alone() => Assert.Single(_scenario.Instance!.Steps);

    [Fact] void should_leave_the_routine_part_of_the_day() => Assert.False(_scenario.Instance!.IsRetired);
}
#endif
