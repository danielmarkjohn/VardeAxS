#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using RemoveRoutineStep = Varde.Routines.RemoveStep.RemoveStep;

namespace Varde.Routines.RemoveStep.when_removing_a_step;

public class and_the_step_is_not_part_of_the_routine : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly CommandScenario<RemoveRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(_morning, "Morgenrutinen", Anchor.EtterFrokost, MemberId.New(), Weekdays.EveryDay, []));
    }

    async Task Because() => _result = await _scenario.Validate(new RemoveRoutineStep(_morning, StepId.New()));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_step_is_not_part_of_the_routine() =>
        _result.ShouldHaveValidationErrorFor(RoutinesMessages.Step_MustBeOnTheRoutine);
}
#endif
