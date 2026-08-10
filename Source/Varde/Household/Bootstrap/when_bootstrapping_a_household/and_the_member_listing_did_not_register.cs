#if DEBUG
using System.Collections.Immutable;
using Cratis.Chronicle.Registrations;
using Varde.Household.Members.Listing;

namespace Varde.Household.Bootstrap.when_bootstrapping_a_household;

/// <summary>
/// The unrecoverable mistake, refused: a household that cannot be read looks exactly like a household
/// with nobody in it.
/// </summary>
/// <remarks>
/// Chronicle isolates a read model that fails to build rather than throwing — one bad artifact must
/// not cost the whole read side — so an unregistered projection answers <b>empty</b>. On a populated
/// household that reads as "fresh deployment", and the bootstrap would add a second administrator to
/// a real ledger. No event in this tree retires a member, so nobody could undo it.
/// <para>
/// The household here is deliberately left empty as well, so the spec cannot pass for the accidental
/// reason that there was somebody to find. What stops the command is the refusal to trust the answer,
/// not the answer.
/// </para>
/// </remarks>
public class and_the_member_listing_did_not_register : given.a_household_being_bootstrapped
{
    async Task Because()
    {
        Registration = new RegistrationOutcome(
            true,
            ImmutableList.Create(
                new ArtifactRegistration(typeof(Member), new InvalidOperationException("could not build"))));

        await Run();
    }

    [Fact] void should_add_nobody() => Assert.Empty(Executed);

    [Fact] void should_not_reach_for_a_system_actor() => Assert.Empty(ActedAs);

    // Failing closed must not mean failing loudly enough to boot-loop the home server: the deployer
    // has to be able to reach the log, and a container that will not stay up has no log to read.
    [Fact] void should_leave_the_app_running() =>
        Assert.Equal(TaskStatus.RanToCompletion, Work.Status);
}
#endif
