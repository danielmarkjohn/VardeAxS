#if DEBUG
using Varde.Upkeep.LetGo;
using Varde.Upkeep.TakeOn;

using SeeToUpkeep = Varde.Upkeep.SeeTo.SeeTo;

namespace Varde.Upkeep.SeeTo.when_seeing_to_something;

// Driven from real events rather than a hand-seeded read model, because the rule under test is
// exactly whether the projection carries let-go-ness through to the validator. A hand-seeded
// UpkeepItem with IsLetGo already true would assert the rule against a world built by hand and stay
// green while the projection that has to build it produced nothing.
public class and_the_household_has_let_it_go : Specification
{
    readonly UpkeepId _theOldBike = UpkeepId.New();
    readonly CommandScenario<SeeToUpkeep> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent).WithToday(new DateOnly(2026, 8, 11));

        _scenario.Given.ForEventSource(_theOldBike).Events(
            new UpkeepTakenOn("Service på sykkelen", new Cadence(12), SeenOn.Never),
            new UpkeepLetGo());
    }

    async Task Because() => _result = await _scenario.Validate(new SeeToUpkeep(_theOldBike));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_household_no_longer_looks_after_it() =>
        _result.ShouldHaveValidationErrorFor(UpkeepMessages.SeeTo_HasBeenLetGo);
}
#endif
