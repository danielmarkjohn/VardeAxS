#if DEBUG
namespace Varde.Identity.when_signing_in;

/// <summary>
/// A parent has a code, so tapping alone is a failed attempt like any other.
/// </summary>
/// <remarks>
/// The counter assertion is half the spec. "I did not type anything" is not a weaker guess than a
/// wrong one, and exempting the empty submission would hand anyone an unlimited, unrated way of
/// probing which members are credential-less.
/// </remarks>
public class and_a_parent_taps_their_face_without_typing_anything : given.a_household_at_the_picker
{
    void Establish() => GivenMember(MemberRole.Parent, "hashed:4321", requiresPin: true);

    async Task Because() => Result = await SignIn(string.Empty);

    [Fact] void should_refuse_them() =>
        Assert.Equal(StatusCodes.Status401Unauthorized, StatusOf(Result));

    [Fact] void should_count_it_against_them() => Assert.Equal(1, FailedAttempts());
}
#endif
