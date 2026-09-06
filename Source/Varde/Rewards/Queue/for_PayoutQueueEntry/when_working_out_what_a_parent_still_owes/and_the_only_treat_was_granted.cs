#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Claim;
using Varde.Rewards.Grant;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

public class and_the_only_treat_was_granted : given.a_household_whose_history_is_projected
{
    readonly ClaimId _claim = ClaimId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Vaske bilen", _saturday, 40),
            new RewardClaimed(_claim, RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(40), _saturday),
            new RewardGranted(_claim, _saturday.AddDays(1)));

    async Task Because() => await WhatIsStillOwed();

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_leave_nobody_on_the_follow_up_list() => Assert.Empty(Queue);
}
#endif
