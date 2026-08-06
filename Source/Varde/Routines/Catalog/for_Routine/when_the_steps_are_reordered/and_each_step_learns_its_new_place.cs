#if DEBUG
using Varde.Chores;
using Varde.Routines.AddStep;
using Varde.Routines.Define;
using Varde.Routines.ReorderSteps;

namespace Varde.Routines.Catalog.for_Routine.when_the_steps_are_reordered;

// Order arrives one step at a time, by an event that names the step it moves. That is the only way a
// projection can change a child, and it is why the reorder command fans out rather than carrying the
// list — see ReorderSteps for the whole argument.
public class and_each_step_learns_its_new_place : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _getDressed = StepId.New();
    readonly StepId _eatBreakfast = StepId.New();
    readonly StepId _brushTeeth = StepId.New();
    ReadModelScenario<Routine> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_morning)
            .Events(
                new RoutineDefined("Morgenrutinen", Anchor.NårJegVåkner, MemberId.New(), Weekdays.SchoolDays),
                new StepAddedToRoutine(_getDressed, "Når jeg står opp,", "så tar jeg på meg klær.", ChoreId.NotSet, 0),
                new StepAddedToRoutine(_eatBreakfast, "Når jeg er kledd,", "så spiser jeg frokost.", ChoreId.NotSet, 1),
                new StepAddedToRoutine(_brushTeeth, "Når jeg har spist,", "så pusser jeg tenner.", ChoreId.NotSet, 2),
                new RoutineStepMoved(_eatBreakfast, 0),
                new RoutineStepMoved(_brushTeeth, 1),
                new RoutineStepMoved(_getDressed, 2),
                new RoutineStepsReordered(3));

    [Fact] void should_still_hold_every_step() => Assert.Equal(3, _scenario.Instance!.Steps.Count());

    [Fact] void should_read_out_in_the_new_order() =>
        Assert.Equal(
            [_eatBreakfast, _brushTeeth, _getDressed],
            _scenario.Instance!.OrderedSteps().Select(step => step.StepId));

    [Fact] void should_leave_the_plans_themselves_untouched() =>
        Assert.Equal(
            "så tar jeg på meg klær.",
            _scenario.Instance!.Steps.Single(step => step.StepId == _getDressed).Then.Value);
}
#endif
