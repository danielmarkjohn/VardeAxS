#if DEBUG
using Varde.Chores;
using Varde.Routines.AddStep;
using Varde.Routines.Define;
using Varde.Routines.RemoveStep;

namespace Varde.Routines.Catalog.for_Routine.when_a_step_is_removed;

public class and_it_leaves_the_plan : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _getDressed = StepId.New();
    readonly StepId _brushTeeth = StepId.New();
    ReadModelScenario<Routine> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_morning)
            .Events(
                new RoutineDefined("Morgenrutinen", Anchor.NårJegVåkner, MemberId.New(), Weekdays.SchoolDays),
                new StepAddedToRoutine(_getDressed, "Når jeg står opp,", "så tar jeg på meg klær.", ChoreId.NotSet, 0),
                new StepAddedToRoutine(_brushTeeth, "Når jeg har spist,", "så pusser jeg tenner.", ChoreId.NotSet, 1),
                new StepRemovedFromRoutine(_brushTeeth));

    [Fact] void should_keep_the_step_that_stayed() =>
        Assert.Equal([_getDressed], _scenario.Instance!.OrderedSteps().Select(step => step.StepId));

    [Fact] void should_no_longer_claim_the_removed_step() => Assert.False(_scenario.Instance!.Has(_brushTeeth));
}
#endif
