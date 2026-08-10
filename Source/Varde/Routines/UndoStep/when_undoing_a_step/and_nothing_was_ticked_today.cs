#if DEBUG
using Varde.Routines.Progress;

using UndoRoutineStep = Varde.Routines.UndoStep.UndoStep;

namespace Varde.Routines.UndoStep.when_undoing_a_step;

public class and_nothing_was_ticked_today : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<UndoRoutineStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(new DateOnly(2026, 3, 14));
        _scenario.Given.ForEventSource(_emily).ReadModel(new MemberRoutineLog(_emily, []));
    }

    async Task Because() => _result = await _scenario.Execute(
        new UndoRoutineStep(_emily, RoutineId.New(), StepId.New()));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    // Describes the state rather than suggesting a mistake. There is nothing to undo, which is not
    // the same as the child having done something wrong.
    [Fact] void should_say_the_step_is_not_ticked_off_today() =>
        _result.ShouldHaveValidationErrorFor(RoutinesMessages.UndoStep_NotDoneToday);
}
#endif
