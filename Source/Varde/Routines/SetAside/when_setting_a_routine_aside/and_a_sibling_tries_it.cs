#if DEBUG
using Varde.Routines.CompleteStep;
using Varde.Routines.Progress;
using SetRoutineAside = Varde.Routines.SetAside.SetAside;

namespace Varde.Routines.SetAside.when_setting_a_routine_aside;

// pi-lens-ignore: lsp:CS0246
public class and_a_sibling_tries_it : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oliver = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly CommandScenario<SetRoutineAside> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_oliver, MemberRole.Child).WithToday(_today);
        _scenario.Given.ForEventSource(_emily).ReadModel(
            new MemberRoutineLog(
                _emily,
                [new RoutineStepDone(StepCompletionId.New(), _morning, StepId.New(), "done", _today)]));
    }

    async Task Because() =>
        _result = await _scenario.Validate(new SetRoutineAside(_emily, _morning));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_sibling() => _result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_say_it_is_somebody_elses_routine() =>
        _result.ShouldHaveValidationErrorFor(OwnRoutineMessage());

    // pi-lens-ignore: lsp:CS0103
    static string OwnRoutineMessage() => RoutinesMessages.Routine_MustBeOwnRoutine;
}
#endif
