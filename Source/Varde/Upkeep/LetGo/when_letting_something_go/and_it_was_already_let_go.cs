#if DEBUG
using Varde.Upkeep.TakeOn;

using LetUpkeepGo = Varde.Upkeep.LetGo.LetGo;

namespace Varde.Upkeep.LetGo.when_letting_something_go;

// Driven from real events, because the rule under test is whether the projection carries let-go-ness
// through to the validator at all.
public class and_it_was_already_let_go : Specification
{
    readonly UpkeepId _theOldKettle = UpkeepId.New();
    readonly CommandScenario<LetUpkeepGo> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_theOldKettle).Events(
            new UpkeepTakenOn("Avkalke vannkokeren", new Cadence(4), SeenOn.Never),
            new UpkeepLetGo());
    }

    async Task Because() => _result = await _scenario.Validate(new LetUpkeepGo(_theOldKettle));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_was_already_let_go() =>
        _result.ShouldHaveValidationErrorFor(UpkeepMessages.LetGo_AlreadyLetGo);
}
#endif
