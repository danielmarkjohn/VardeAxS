#if DEBUG
using Varde.Chores;

namespace Varde.Progression.for_UnlockLadder.when_working_out_what_a_chore_pays;

public class and_it_is_a_plikt_whose_definition_carries_a_reward : Specification
{
    RewardAmount _paid = null!;

    void Because() => _paid = UnlockLadder.RewardFor(ChoreKind.Plikt, new RewardAmount(15));

    [Fact] void should_pay_nothing_at_all() => Assert.Equal(RewardAmount.Nothing, _paid);
}
#endif
