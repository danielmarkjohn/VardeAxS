#if DEBUG
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Members.Add.when_adding_a_member;

/// <summary>
/// A child is added with no code at all — the shape decision <c>D12</c> settles.
/// </summary>
/// <remarks>
/// The event assertions are the point rather than the success: an unset verifier with the
/// requirement flag still standing would be a member who can never sign in, and a set requirement
/// with an unset verifier is exactly the state <c>IdentityEndpoints.SignIn</c> refuses forever.
/// </remarks>
public class and_the_child_signs_in_by_tapping_her_own_face : given.an_administrator_adding_a_member
{
    readonly DisplayName _name = $"Emily {Guid.NewGuid():N}";

    async Task Because() => Result = await Scenario.Execute(
        new AddMember(_name, "fox", MemberRole.Child, Varde.Identity.Pin.NotSet));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_open_the_members_stream_with_no_credential_at_all() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<MemberJoinedHousehold>(
            @event =>
                @event.Name == _name &&
                @event.Avatar.Value == "fox" &&
                @event.Role == MemberRole.Child &&
                @event.PinHash == Varde.Identity.PinHash.NotSet &&
                !@event.RequiresPin);

    [Fact] async Task should_append_nothing_besides_the_joining() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
