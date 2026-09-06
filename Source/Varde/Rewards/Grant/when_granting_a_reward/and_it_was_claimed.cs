#if DEBUG
using GrantReward = Varde.Rewards.Grant.Grant;

namespace Varde.Rewards.Grant.when_granting_a_reward;

public class and_it_was_claimed : given.a_parent_fulfilling_a_promise
{
    void Establish() => GivenClaim();

    async Task Because() => Result = await Scenario.Execute(new GrantReward(Emily, Claim));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_record_which_promise_was_fulfilled_and_when() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RewardGranted>(
            Emily,
            @event => @event.ClaimId == Claim && @event.GrantedOn == Today);
}
#endif
