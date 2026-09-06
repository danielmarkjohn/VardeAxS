#if DEBUG
namespace Varde.Identity.when_signing_in;

public class and_a_member_who_stepped_back_types_the_right_code : given.a_household_at_the_picker
{
    void Establish() =>
        GivenMember(MemberRole.Parent, "hashed:4321", requiresPin: true, isHere: false);

    async Task Because() => Result = await SignIn("4321");

    [Fact] void should_answer_like_a_wrong_code() =>
        Assert.Equal(StatusCodes.Status401Unauthorized, StatusOf(Result));

    [Fact] void should_reveal_nothing_about_why() => Assert.Equal(1, FailedAttempts());
}
#endif
