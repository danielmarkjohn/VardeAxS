#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Household.Members.Listing.for_Member.when_a_member_joins_the_household;

/// <summary>
/// The creating event alone, for a member the picker does have to draw a keypad for.
/// </summary>
public class and_they_bring_a_code_with_them : Specification
{
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<Member> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_mum).Events(
            new MemberJoinedHousehold("Mamma", "owl", MemberRole.Parent, "hashed:4321", true));

    [Fact] void should_be_a_parent() => Assert.Equal(MemberRole.Parent, _scenario.Instance!.Role);

    [Fact] void should_be_here() => Assert.True(_scenario.Instance!.IsHere);

    [Fact] void should_tell_the_picker_to_ask_her_for_her_code() =>
        Assert.True(_scenario.Instance!.RequiresPin);
}
#endif
