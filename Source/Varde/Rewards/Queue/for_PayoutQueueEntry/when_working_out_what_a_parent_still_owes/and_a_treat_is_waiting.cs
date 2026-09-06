#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Claim;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

public class and_a_treat_is_waiting : given.a_household_whose_history_is_projected
{
    readonly ClaimId _claim = ClaimId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Vaske bilen", _saturday, 40),
            new RewardClaimed(_claim, RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), _saturday));

    async Task Because() => await WhatIsStillOwed();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_the_member_in_front_of_the_parent_without_a_money_balance() => Assert.Equal(0, Assert.Single(Queue).Owed.Value);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_show_what_the_household_still_promised() => Assert.Equal(_claim, Assert.Single(Assert.Single(Queue).Promises).ClaimId);
}
#endif
