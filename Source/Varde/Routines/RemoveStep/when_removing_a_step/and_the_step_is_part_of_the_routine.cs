#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;

using RemoveRoutineStep = Varde.Routines.RemoveStep.RemoveStep;

namespace Varde.Routines.RemoveStep.when_removing_a_step;

public class and_the_step_is_part_of_the_routine : Specification
{
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _brushTeeth = StepId.New();
    readonly CommandScenario<RemoveRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.EtterFrokost,
                MemberId.New(),
                Weekdays.SchoolDays,
                [new RoutineStep(_brushTeeth, "Når jeg har spist,", "så pusser jeg tenner.", ChoreId.NotSet, 0)]));
    }

    async Task Because() => _result = await _scenario.Execute(new RemoveRoutineStep(_morning, _brushTeeth));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_take_the_step_off_the_plan() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<StepRemovedFromRoutine>(
            _morning,
            @event => @event.StepId == _brushTeeth);

    // Editing the plan touches only the routine's stream. Every day the step was already ticked on
    // lives on the member's stream and is left exactly as it was recorded.
    [Fact] async Task should_append_nothing_besides_the_removal() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
