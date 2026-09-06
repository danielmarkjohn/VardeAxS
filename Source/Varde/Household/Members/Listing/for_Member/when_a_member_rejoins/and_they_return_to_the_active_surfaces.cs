#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.Rejoin;
using Varde.Household.Members.StepBack;

namespace Varde.Household.Members.Listing.for_Member.when_a_member_rejoins;

// pi-lens-ignore: lsp:CS0246
public class and_they_return_to_the_active_surfaces : Specification
{
    readonly MemberId _dad = MemberId.New();
    ReadModelScenario<Member> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_dad).Events(
            new MemberJoinedHousehold("Pappa", "bear", MemberRole.Parent, "hashed:1234", true),
            new MemberSteppedBack(),
            new MemberRejoinedHousehold());

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_be_here_again() => Assert.True(_scenario.Instance!.IsHere);

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_keep_his_name() => Assert.Equal("Pappa", _scenario.Instance!.Name.Value);

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_keep_his_role() => Assert.Equal(MemberRole.Parent, _scenario.Instance!.Role);
}
#endif
