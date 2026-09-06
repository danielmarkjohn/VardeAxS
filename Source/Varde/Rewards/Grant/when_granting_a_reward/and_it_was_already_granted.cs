#if DEBUG
using GrantReward = Varde.Rewards.Grant.Grant;

namespace Varde.Rewards.Grant.when_granting_a_reward;

public class and_it_was_already_granted : given.a_parent_fulfilling_a_promise
{
    void Establish() => GivenClaim(grantedOn: new DateOnly(2026, 3, 20));

    async Task Because() => Result = await Scenario.Validate(new GrantReward(Emily, Claim));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_say_the_promise_was_already_fulfilled() => Result.ShouldHaveValidationErrorFor(RewardsMessages.Grant_AlreadyGranted);
}
#endif
