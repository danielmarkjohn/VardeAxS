#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.SetRole;

namespace Varde.Household.Members.Listing.for_Member.when_a_members_role_changes;

// pi-lens-ignore: lsp:CS0246
public class and_their_authority_changes_in_place : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<Member> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234", true),
            new MemberRoleChanged(MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_keep_her_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_make_her_a_parent() => Assert.Equal(MemberRole.Parent, _scenario.Instance!.Role);

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS1061
    [Fact] void should_leave_her_on_the_household_surfaces() => Assert.True(_scenario.Instance!.IsHere);
}
#endif
