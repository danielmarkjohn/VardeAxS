#if DEBUG
using Varde.Household.Members.Listing;

using WelcomeBack = Varde.Household.Members.Rejoin.Rejoin;

namespace Varde.Household.Members.Rejoin.when_a_member_rejoins;

// pi-lens-ignore: lsp:CS0246
public class and_somebody_returns : Specification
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
            new Member(_dad, "Pappa", "bear", MemberRole.Parent, true, false));
    }

    async Task Because() => _result = await _scenario.Execute(new WelcomeBack(_dad));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] async Task should_record_that_he_returned() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MemberRejoinedHousehold>(_dad);

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] async Task should_append_nothing_besides_the_return() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
