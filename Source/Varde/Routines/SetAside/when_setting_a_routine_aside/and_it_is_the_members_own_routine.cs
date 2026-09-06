#if DEBUG
using Varde.Routines.CompleteStep;
using Varde.Routines.Progress;

using SetRoutineAside = Varde.Routines.SetAside.SetAside;

namespace Varde.Routines.SetAside.when_setting_a_routine_aside;

// pi-lens-ignore: lsp:CS0246
public class and_it_is_the_members_own_routine : Specification
{
    readonly DateOnly _today = new(2026, 3, 14);
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly CommandScenario<SetRoutineAside> _scenario = new();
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
                        StepId.New(),
                        "så gjorde jeg det.",
                        _today)
                ]));
    }

    async Task Because() =>
        _result = await _scenario.Execute(new SetRoutineAside(_emily, _morning));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_close_the_routine_for_today() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RoutineSetAsideForToday>(
            _emily,
            @event => @event.RoutineId == _morning && @event.SetAsideOn == _today);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] async Task should_append_nothing_besides_the_exit() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
