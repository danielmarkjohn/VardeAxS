#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.SetPin;
using Varde.Identity;

namespace Varde.Household.Members.Listing.for_Member.when_a_code_is_given_or_taken_off;

/// <summary>
/// The picker's copy of the requirement follows the member's stream, so the keypad appears and
/// disappears without anybody reloading the tablet.
/// </summary>
public class and_the_picker_learns_about_it : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<Member> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, PinHash.NotSet, false),
            new MemberPinSet("hashed:1234"),
            new MemberPinCleared());

    [Fact] void should_end_up_asking_her_for_nothing_again() =>
        Assert.False(_scenario.Instance!.RequiresPin);

    [Fact] void should_leave_the_rest_of_her_alone() =>
        Assert.Equal("Emily", _scenario.Instance!.Name.Value);
}
#endif
