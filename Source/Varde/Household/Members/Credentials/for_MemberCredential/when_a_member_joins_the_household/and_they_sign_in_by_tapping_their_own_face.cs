#if DEBUG
using Varde.Household.Members.Add;
using Varde.Identity;

namespace Varde.Household.Members.Credentials.for_MemberCredential.when_a_member_joins_the_household;

/// <summary>
/// The creating event alone, for a member with no code — the state <c>D12</c> makes ordinary.
/// </summary>
public class and_they_sign_in_by_tapping_their_own_face : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<MemberCredential> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, PinHash.NotSet, false));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_ask_her_for_nothing() => Assert.False(_scenario.Instance!.RequiresPin);

    // The blank verifier is the consequence of the state, never the way it is read. See the remarks
    // on MemberCredential for why deciding from emptiness is the defect this shape removes.
    [Fact] void should_hold_no_verifier() => Assert.Equal(PinHash.NotSet, _scenario.Instance!.PinHash);
}
#endif
