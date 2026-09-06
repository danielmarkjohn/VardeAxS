#if DEBUG
using Varde.Routines.Progress;
using SetRoutineAside = Varde.Routines.SetAside.SetAside;

namespace Varde.Routines.SetAside.when_setting_a_routine_aside;

// pi-lens-ignore: lsp:CS0246
public class and_it_has_not_started : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly RoutineId _morning = RoutineId.New();
    readonly CommandScenario<SetRoutineAside> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_emily, MemberRole.Child).WithToday(new DateOnly(2026, 3, 14));
        _scenario.Given.ForEventSource(_emily).ReadModel(new MemberRoutineLog(_emily, []));
    }

    async Task Because() =>
        _result = await _scenario.Validate(new SetRoutineAside(_emily, _morning));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_untouched_routine() => _result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_ask_for_a_start_before_an_exit() =>
        _result.ShouldHaveValidationErrorFor(StartFirstMessage());

    // pi-lens-ignore: lsp:CS0103
    static string StartFirstMessage() => RoutinesMessages.SetAside_MustHaveStarted;
}
#endif
