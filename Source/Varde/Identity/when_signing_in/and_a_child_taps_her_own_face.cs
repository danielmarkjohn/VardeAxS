#if DEBUG
using System.Security.Claims;

namespace Varde.Identity.when_signing_in;

/// <summary>
/// The whole of <c>D4</c>, finally reaching the server: a member with no code is signed in by
/// selection alone.
/// </summary>
public class and_a_child_taps_her_own_face : given.a_household_at_the_picker
{
    void Establish() => GivenMember(MemberRole.Child, PinHash.NotSet, requiresPin: false);

    async Task Because() => Result = await SignIn(string.Empty);

    [Fact] void should_let_her_in() => Assert.Equal(StatusCodes.Status200OK, StatusOf(Result));

    [Fact] void should_answer_with_who_she_is() =>
        Assert.Equal("Emily", Assert.IsType<CurrentMember>(((IValueHttpResult)Result).Value).Name);

    // The one that matters most. A refusal counts towards a five-strike lockout, so a PIN-less path
    // that recorded a failure would lock a seven-year-old out of her own board in five taps, having
    // typed nothing — and the success path clears the counter, so nothing downstream would show it.
    [Fact] void should_leave_the_lockout_counter_untouched() => Assert.Equal(0, FailedAttempts());

    [Fact] void should_mark_the_cookie_as_tap_only() =>
        Assert.Equal(bool.FalseString, IssuedPrincipal().FindFirstValue(MemberClaims.PinProven));

    [Fact] void should_bind_the_cookie_to_the_current_credential_generation() =>
        Assert.Equal("1", IssuedPrincipal().FindFirstValue(MemberClaims.CredentialVersion));
}
#endif
