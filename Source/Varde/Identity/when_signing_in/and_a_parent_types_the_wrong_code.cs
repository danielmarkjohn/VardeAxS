#if DEBUG
namespace Varde.Identity.when_signing_in;

/// <summary>
/// The rate limit is the only thing standing between a curious sibling and a parent's account —
/// ten thousand guesses is not many — so a wrong code has to keep counting.
/// </summary>
public class and_a_parent_types_the_wrong_code : given.a_household_at_the_picker
{
    readonly List<int> _counts = [];

    void Establish() => GivenMember(MemberRole.Parent, "hashed:4321", requiresPin: true);

    async Task Because()
    {
        Result = await SignIn("1111");
        _counts.Add(FailedAttempts());
        await SignIn("2222");
        _counts.Add(FailedAttempts());
    }

    [Fact] void should_refuse_them() =>
        Assert.Equal(StatusCodes.Status401Unauthorized, StatusOf(Result));

    [Fact] void should_count_every_guess() => Assert.Equal([1, 2], _counts);
}
#endif
