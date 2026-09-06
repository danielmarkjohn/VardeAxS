#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.PayOut;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// A member who is square with the household is not a follow-up. Leaving them on the list at zero
// would turn the one screen a parent uses to keep a promise into a roster of everyone in the house.
public class and_everything_earned_has_been_handed_over : given.a_household_whose_history_is_projected
{
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 7);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Vaske bilen", _saturday, 40),
            new RewardSettled(SettlementId.New(), new RewardAmount(40), SettlementKind.Cash, _mum, new DateOnly(2026, 3, 14)));

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_have_nobody_left_to_chase() => Assert.Empty(Queue);
}
#endif
