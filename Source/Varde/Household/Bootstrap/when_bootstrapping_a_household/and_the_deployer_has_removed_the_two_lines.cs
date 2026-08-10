#if DEBUG
namespace Varde.Household.Bootstrap.when_bootstrapping_a_household;

/// <summary>
/// The shape a real deployment is actually in once the household is up: both keys present, both
/// empty.
/// </summary>
/// <remarks>
/// The sibling spec removes the keys entirely, which is the tidy case and <b>not</b> the one that
/// happens. <c>deploy/docker-compose.yml</c> maps both variables unconditionally with a
/// <c>${…:-}</c> default, so once the deployer deletes the two lines from <c>.env</c> the container
/// still receives them — as empty strings. If "configured" were tested as "the key exists", every
/// boot for the rest of the household's life would send an <c>Add</c> with no name and log an error
/// about it, and the deployer would have no idea what they had done wrong.
/// </remarks>
public class and_the_deployer_has_removed_the_two_lines : given.a_household_being_bootstrapped
{
    async Task Because()
    {
        Configuration[FirstAdministrator.NameKey] = string.Empty;
        Configuration[FirstAdministrator.PinKey] = "   ";
        await Run();
    }

    [Fact] void should_add_nobody() => Assert.Empty(Executed);

    [Fact] void should_not_reach_for_a_system_actor() => Assert.Empty(ActedAs);

    [Fact] async Task should_not_read_the_member_listing() =>
        await ReadModels.DidNotReceive().GetInstances<Members.Listing.Member>();
}
#endif
