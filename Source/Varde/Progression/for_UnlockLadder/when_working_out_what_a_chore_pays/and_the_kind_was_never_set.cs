#if DEBUG
using Varde.Chores;

namespace Varde.Progression.for_UnlockLadder.when_working_out_what_a_chore_pays;

public class and_the_kind_was_never_set : Specification
{
    RewardAmount _paid = null!;

    void Because() => _paid = UnlockLadder.RewardFor(ChoreKind.None, new RewardAmount(15));

    [Fact] void should_pay_nothing_at_all() => Assert.Equal(RewardAmount.Nothing, _paid);
}
#endif
