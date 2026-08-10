#if DEBUG
namespace Varde.Household.Bootstrap.when_bootstrapping_a_household;

/// <summary>
/// A mistyped <c>.env</c>: the name arrived and the PIN did not.
/// </summary>
/// <remarks>
/// The command is sent anyway, and that is the decision worth pinning. Treating a half-configured
/// deployment as "nothing was asked for" would turn a typo into total silence on the one boot where
/// the deployer is standing there waiting for a member picker to appear. Sending it means the
/// household's own rule answers instead — <c>AddValidator</c> refuses a credential-less
/// administrator, because that account can change everybody else's PIN — and the deployer reads
/// their actual mistake in the log.
/// </remarks>
public class and_only_the_name_was_configured : given.a_household_being_bootstrapped
{
    async Task Because()
    {
        Configuration[FirstAdministrator.PinKey] = null;
        await Run();
    }

    [Fact] void should_still_ask_the_household() => Assert.Single(Executed);

    [Fact] void should_ask_with_no_code_so_the_domain_can_object() =>
        Assert.Equal(string.Empty, AddedMember()!.Pin.Value);
}
#endif
