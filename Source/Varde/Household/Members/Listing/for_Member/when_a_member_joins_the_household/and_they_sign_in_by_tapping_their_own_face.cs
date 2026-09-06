#if DEBUG
using Varde.Household.Members.Add;
using Varde.Identity;

namespace Varde.Household.Members.Listing.for_Member.when_a_member_joins_the_household;

/// <summary>
/// The creating event alone, for the member the picker must not draw a keypad for.
/// </summary>
public class and_they_sign_in_by_tapping_their_own_face : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<Member> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, PinHash.NotSet, false));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_be_shown_by_her_name() => Assert.Equal("Emily", _scenario.Instance!.Name.Value);

    [Fact] void should_be_shown_by_her_picture() => Assert.Equal("fox", _scenario.Instance!.Avatar.Value);

    [Fact] void should_be_a_child() => Assert.Equal(MemberRole.Child, _scenario.Instance!.Role);

    [Fact] void should_be_here() => Assert.True(_scenario.Instance!.IsHere);

    [Fact] void should_tell_the_picker_to_ask_her_for_nothing() =>
        Assert.False(_scenario.Instance!.RequiresPin);
}
#endif
