#if DEBUG
namespace Varde.Identity.when_signing_in;

/// <summary>
/// Five taps is exactly the number that used to lock her out. It still has to be five ordinary
/// sign-ins.
/// </summary>
/// <remarks>
/// The count is <c>IdentityEndpoints.MaxAttempts</c> rather than a literal five, so this spec
/// follows the limit if the household ever changes it.
/// </remarks>
public class and_she_taps_it_five_times_in_a_row : given.a_household_at_the_picker
{
    readonly List<int> _statuses = [];

    void Establish() => GivenMember(MemberRole.Child, PinHash.NotSet, requiresPin: false);

    async Task Because()
    {
        for (var attempt = 0; attempt < IdentityEndpoints.MaxAttempts; attempt++)
        {
            _statuses.Add(StatusOf(await SignIn(string.Empty)));
        }
    }

    [Fact] void should_let_her_in_every_single_time() =>
        Assert.Equal(Enumerable.Repeat(StatusCodes.Status200OK, IdentityEndpoints.MaxAttempts), _statuses);

    [Fact] void should_still_have_counted_nothing_against_her() => Assert.Equal(0, FailedAttempts());
}
#endif
