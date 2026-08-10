#if DEBUG
using Varde.Chores;
using Varde.Routines.Catalog;
using Varde.Routines.Progress;

using TickStep = Varde.Routines.CompleteStep.CompleteStep;

namespace Varde.Routines.CompleteStep.when_completing_a_step;

// A parent may tick on a child's behalf — a seven-year-old is often not the one holding the tablet.
// A sibling may not, and that is the only reason the member is named in the payload at all.
public class and_another_child_taps_it_for_her : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herBrother = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly StepId _clearThePlate = StepId.New();
    readonly CommandScenario<TickStep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_herBrother, MemberRole.Child).WithToday(_today);

        _scenario.Given.ForEventSource(_emily).ReadModel(new MemberRoutineLog(_emily, []));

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

    [Fact] void should_say_it_is_not_his_routine_to_tick() =>
        _result.ShouldHaveValidationErrorFor(RoutinesMessages.Routine_MustBeOwnRoutine);
}
#endif
