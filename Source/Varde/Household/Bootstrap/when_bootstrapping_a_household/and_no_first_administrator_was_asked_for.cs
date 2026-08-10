#if DEBUG
namespace Varde.Household.Bootstrap.when_bootstrapping_a_household;

/// <summary>
/// The steady state: the deployer has removed both lines, and every boot for the rest of the
/// household's life takes this path.
/// </summary>
/// <remarks>
/// It also covers a Development boot, where <c>appsettings.Development.json</c> sets neither key and
/// the development seeder is the only thing allowed to write a household.
/// </remarks>
public class and_no_first_administrator_was_asked_for : given.a_household_being_bootstrapped
{
    async Task Because()
    {
        Configuration.Clear();
        await Run();
    }

    [Fact] void should_add_nobody() => Assert.Empty(Executed);

    [Fact] void should_not_reach_for_a_system_actor() => Assert.Empty(ActedAs);

    // A BackgroundService that throws stops the host by default, so "does nothing" has to include
    // "does not take the app down on the way".
    [Fact] void should_not_fault_the_host() =>
        Assert.Equal(TaskStatus.RanToCompletion, Work.Status);

    // Reading the configuration comes first on purpose. An unconfigured boot must not wait on
    // Chronicle or touch the read side at all — this is every boot forever, and it has to cost
    // nothing.
    [Fact] async Task should_not_read_the_member_listing() =>
        await ReadModels.DidNotReceive().GetInstances<Members.Listing.Member>();
}
#endif
