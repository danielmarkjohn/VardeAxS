#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;

using TickStep = Varde.Routines.CompleteStep.CompleteStep;

namespace Varde.Routines.CompleteStep.when_completing_a_step;

// Refused so the day's record stays honest — two entries for one step would make "two of five done"
// read as four. The message states the fact and stops there: the step is already done, not "you
// already did that".
public class and_the_step_was_already_ticked_today : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _clearThePlate = StepId.New();
    readonly CommandScenario<TickStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberRoutineLog(
                _emily,
                [
                    new RoutineStepDone(
                        StepCompletionId.New(),
                        _morning,
                        _clearThePlate,
                        "så setter jeg tallerkenen i oppvaskmaskinen.",
                        _today)
                ]));

        _scenario.Given.ForEventSource(_morning).ReadModel(
            new Routine(
                _morning,
                "Morgenrutinen",
                Anchor.EtterFrokost,
                _emily,
                Weekdays.SchoolDays,
                [
                    new RoutineStep(
                        _clearThePlate,
                        "Når jeg er ferdig med frokost,",
                        "så setter jeg tallerkenen i oppvaskmaskinen.",
                        ChoreId.NotSet,
                        0)
                ]));
    }

    async Task Because() => _result = await _scenario.Validate(new TickStep(_emily, _morning, _clearThePlate));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_step_is_already_done_today() =>
        _result.ShouldHaveValidationErrorFor(RoutinesMessages.CompleteStep_AlreadyDoneToday);
}
#endif
