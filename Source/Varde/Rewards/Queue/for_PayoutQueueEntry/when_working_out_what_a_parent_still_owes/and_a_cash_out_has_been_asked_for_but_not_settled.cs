#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Claim;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// Asking for the money is not receiving it. A cash-out is priced at nothing, so it covers no
// completion and takes nothing off the balance — the queue must still chase the full amount, which
// is the whole point of the request having been made.
public class and_a_cash_out_has_been_asked_for_but_not_settled : given.a_household_whose_history_is_projected
{
    readonly RewardId _penger = RewardId.New();
    readonly DateOnly _saturday = new(2026, 3, 7);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Vaske bilen", _saturday, 40),
            new RewardClaimed(ClaimId.New(), _penger, "Penger", RewardKind.Cash, RewardAmount.Nothing, new DateOnly(2026, 3, 14)));

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_still_owe_every_krone_of_it() => Assert.Equal(40, Queue.Single().Owed.Value);

    [Fact] void should_still_list_the_chore_that_earned_it() =>
        Assert.Equal(["Vaske bilen"], Queue.Single().Unsettled.Select(completion => completion.Title.Value));
}
#endif
