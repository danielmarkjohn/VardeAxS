#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.SetProfile;

namespace Varde.Household.Members.Listing.for_Member.when_a_member_changes_their_profile;

// pi-lens-ignore: lsp:CS0246
public class and_the_picker_keeps_the_same_person : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<Member> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold(
                "Emily",
                "fox",
                MemberRole.Child,
                "hashed:1234",
                true),
            new MemberProfileChanged("Em", "dragon"));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_the_member_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_use_the_new_name() => Assert.Equal("Em", _scenario.Instance!.Name.Value);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_use_the_new_picture() => Assert.Equal("dragon", _scenario.Instance!.Avatar.Value);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_leave_authority_and_presence_alone()
    {
        Assert.Equal(MemberRole.Child, _scenario.Instance!.Role);
        Assert.True(_scenario.Instance.IsHere);
        Assert.True(_scenario.Instance.RequiresPin);
    }
}
#endif
