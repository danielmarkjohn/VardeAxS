#if DEBUG
using System.Security.Claims;

namespace Varde.Identity.when_signing_in;

/// <summary>
/// The path that has to keep working unchanged: a member with a code proves it and is let in.
/// </summary>
public class and_a_parent_types_the_right_code : given.a_household_at_the_picker
{
    void Establish() => GivenMember(
        MemberRole.Parent,
        "hashed:4321",
        requiresPin: true,
        credentialVersion: 7);

    async Task Because()
    {
        await SignIn("1111");
        Result = await SignIn("4321");
    }

    [Fact] void should_let_them_in() => Assert.Equal(StatusCodes.Status200OK, StatusOf(Result));

    // Clearing the counter is what a proven credential earns, which is exactly why the PIN-less
    // path does not do it: an unauthenticated tap must not be able to wipe the rate limit standing
    // against somebody else's account.
    [Fact] void should_forgive_the_earlier_guess() => Assert.Equal(0, FailedAttempts());

    [Fact] void should_record_that_the_pin_was_proved() =>
        Assert.Equal(bool.TrueString, IssuedPrincipal().FindFirstValue(MemberClaims.PinProven));

    [Fact] void should_bind_the_cookie_to_the_proved_credential_generation() =>
        Assert.Equal("7", IssuedPrincipal().FindFirstValue(MemberClaims.CredentialVersion));
}
#endif
