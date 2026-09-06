#if DEBUG
using Varde.Household.Members.Listing;

using WelcomeBack = Varde.Household.Members.Rejoin.Rejoin;

namespace Varde.Household.Members.Rejoin.when_a_member_rejoins;

// pi-lens-ignore: lsp:CS0246
public class and_the_member_never_left : Specification
{
    readonly MemberId _dad = MemberId.New();

    // pi-lens-ignore: lsp:CS0246
    readonly CommandScenario<WelcomeBack> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Administrator);
        _scenario.Services.AddSingleton<IHouseholdAdministration>(new FakeHouseholdAdministration());
        _scenario.Given.ForEventSource(_dad).ReadModel(
            new Member(_dad, "Pappa", "bear", MemberRole.Parent, true));
    }

    async Task Because() => _result = await _scenario.Validate(new WelcomeBack(_dad));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_say_he_is_still_here() =>

        // pi-lens-ignore: lsp:CS0103, lsp:CS1061
        _result.ShouldHaveValidationErrorFor(HouseholdMessages.Rejoin_StillHere);
}
#endif
