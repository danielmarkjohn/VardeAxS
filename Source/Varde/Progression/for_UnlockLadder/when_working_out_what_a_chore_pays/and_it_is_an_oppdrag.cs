#if DEBUG
using Varde.Chores;

namespace Varde.Progression.for_UnlockLadder.when_working_out_what_a_chore_pays;

public class and_it_is_an_oppdrag : Specification
{
    RewardAmount _paid = null!;

    void Because() => _paid = UnlockLadder.RewardFor(ChoreKind.Oppdrag, new RewardAmount(15));

    [Fact] void should_pay_exactly_what_the_chore_says() => Assert.Equal(15, _paid.Value);
}
#endif
