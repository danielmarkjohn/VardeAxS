#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Claim;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// The line the whole breakdown turns on: money spent on the catalogue covers completions exactly the
// way handed-over coins do, because the treat was the payment. Count only the coins and the printed
// line items add up to more than the balance they are meant to explain — a parent reading 90 kr of
// chores under a 40 kr total, with nothing on the screen saying which number to believe.
//
// Emily earned 30 + 30 + 40 = 100 kr across three Saturdays and spent 60 of it on a filmkveld. The
// first two chores are covered by the treat outright, the third is covered as to 60 - 60 = 0 of it,
// so 40 kr is owed and the queue must show exactly the chore that is still unpaid.
public class and_a_treat_has_covered_the_oldest_chores : given.a_household_whose_history_is_projected
{
    readonly RewardId _filmkveld = RewardId.New();
    readonly DateOnly _firstSaturday = new(2026, 3, 7);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Sortere sokker", _firstSaturday, 30),
            Did("Støvsuge stua", _firstSaturday.AddDays(7), 30),
            Did("Vaske bilen", _firstSaturday.AddDays(14), 40),
            new RewardClaimed(ClaimId.New(), _filmkveld, "Filmkveld", RewardKind.Experience, new RewardAmount(60), new DateOnly(2026, 3, 14)));

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_chase_the_one_member_who_is_owed_something() => Assert.Single(Queue);

    [Fact] void should_owe_what_is_left_after_the_treat() =>
        Assert.Equal(40, Queue.Single().Owed.Value);

    [Fact] void should_leave_only_the_chore_the_treat_did_not_reach() =>
        Assert.Equal(["Vaske bilen"], Queue.Single().Unsettled.Select(completion => completion.Title.Value));

    [Fact] void should_have_the_line_items_add_up_to_the_balance() =>
        Assert.Equal(
            Queue.Single().Owed.Value,
            Queue.Single().Unsettled.Sum(completion => completion.Reward.Value));

    [Fact] void should_date_the_wait_from_the_oldest_chore_still_unpaid() =>
        Assert.Equal(_firstSaturday.AddDays(14), Queue.Single().OldestUnsettledOn);
}
#endif
