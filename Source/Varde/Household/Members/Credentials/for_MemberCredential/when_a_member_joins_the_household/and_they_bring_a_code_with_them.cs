#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Household.Members.Credentials.for_MemberCredential.when_a_member_joins_the_household;

/// <summary>
/// The creating event alone, for a member who does have to prove who they are.
/// </summary>
public class and_they_bring_a_code_with_them : Specification
{
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<MemberCredential> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_mum).Events(
            new MemberJoinedHousehold("Mamma", "owl", MemberRole.Parent, "hashed:4321", true));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_mum, _scenario.Instance!.Id);

    [Fact] void should_ask_her_for_her_code() => Assert.True(_scenario.Instance!.RequiresPin);

    [Fact] void should_hold_the_verifier_and_never_the_code() =>
        Assert.Equal("hashed:4321", _scenario.Instance!.PinHash.Value);

    [Fact] void should_start_the_cookie_generation() =>
        Assert.Equal(1, _scenario.Instance!.CredentialVersion);
}
#endif
