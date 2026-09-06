#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.SetPin;
using Varde.Identity;

namespace Varde.Household.Members.Credentials.for_MemberCredential.when_a_code_is_taken_off;

/// <summary>
/// A member who had a code is left signing in by tapping their own picture.
/// </summary>
/// <remarks>
/// The verifier assertion is the one that earns its place. A withdrawn code left on disk is one
/// flipped boolean away from working again, and nothing about the read model would look wrong.
/// </remarks>
public class and_the_verifier_goes_with_it : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<MemberCredential> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234", true),
            new MemberPinCleared(CredentialVersion: 2));

    [Fact] void should_ask_her_for_nothing() => Assert.False(_scenario.Instance!.RequiresPin);

    [Fact] void should_no_longer_hold_the_old_verifier() =>
        Assert.Equal(PinHash.NotSet, _scenario.Instance!.PinHash);

    [Fact] void should_advance_the_cookie_generation() =>
        Assert.Equal(2, _scenario.Instance!.CredentialVersion);
}
#endif
