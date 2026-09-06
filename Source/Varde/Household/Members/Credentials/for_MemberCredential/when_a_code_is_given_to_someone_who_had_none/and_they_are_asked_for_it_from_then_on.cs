#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.SetPin;
using Varde.Identity;

namespace Varde.Household.Members.Credentials.for_MemberCredential.when_a_code_is_given_to_someone_who_had_none;

/// <summary>
/// The path <c>D4</c> named in advance — "we can give her a PIN if a second child makes it
/// necessary" — arriving as two events on the member's own stream rather than as a migration.
/// </summary>
public class and_they_are_asked_for_it_from_then_on : Specification
{
    readonly MemberId _emily = MemberId.New();
    ReadModelScenario<MemberCredential> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, PinHash.NotSet, false),
            new MemberPinSet("hashed:1234", CredentialVersion: 2));

    [Fact] void should_ask_her_for_her_code() => Assert.True(_scenario.Instance!.RequiresPin);

    [Fact] void should_hold_the_new_verifier() =>
        Assert.Equal("hashed:1234", _scenario.Instance!.PinHash.Value);

    [Fact] void should_advance_the_cookie_generation() =>
        Assert.Equal(2, _scenario.Instance!.CredentialVersion);
}
#endif
