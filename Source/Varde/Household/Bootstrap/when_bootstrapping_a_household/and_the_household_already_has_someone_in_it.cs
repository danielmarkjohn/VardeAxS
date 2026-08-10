#if DEBUG
using Varde.Household.Members.Listing;

namespace Varde.Household.Bootstrap.when_bootstrapping_a_household;

/// <summary>
/// Every boot after the first one, and every re-run of <c>deploy.sh</c> before the deployer has got
/// round to removing the two configuration lines.
/// </summary>
/// <remarks>
/// The configuration is still present here on purpose — that is the whole point. Leaving it in place
/// is the normal state of a stack between the first sign-in and the deployer editing <c>.env</c>, and
/// a bootstrap that added a member on every restart would fill the picker with administrators nobody
/// can remove.
/// </remarks>
public class and_the_household_already_has_someone_in_it : given.a_household_being_bootstrapped
{
    async Task Because()
    {
        Members.Add(new Member(MemberId.New(), "Pappa", "bear", MemberRole.Administrator));
        await Run();
    }

    [Fact] void should_add_nobody() => Assert.Empty(Executed);

    [Fact] void should_not_even_reach_for_a_system_actor() => Assert.Empty(ActedAs);
}
#endif
