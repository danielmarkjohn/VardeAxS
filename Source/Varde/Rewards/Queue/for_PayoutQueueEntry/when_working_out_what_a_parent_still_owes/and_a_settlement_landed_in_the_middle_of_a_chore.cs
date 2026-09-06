#if DEBUG
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.PayOut;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// A parent hands over coins, not line items, so a settlement can land part-way through a completion.
// Emily earned 30 + 40 = 70 kr and was handed 50: the first chore is covered outright and the second
// is covered as to 20 of its 40, so it stays in the queue for the 20 that is still owed rather than
// disappearing whole. Dropping it would hide real money; keeping it at its full 40 would promise
// money already handed over.
public class and_a_settlement_landed_in_the_middle_of_a_chore : given.a_household_whose_history_is_projected
{
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _firstSaturday = new(2026, 3, 7);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Sortere sokker", _firstSaturday, 30),
            Did("Vaske bilen", _firstSaturday.AddDays(7), 40),
            new RewardSettled(SettlementId.New(), new RewardAmount(50), SettlementKind.Cash, _mum, new DateOnly(2026, 3, 14)));

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_still_owe_the_part_that_was_not_handed_over() =>
        Assert.Equal(20, Queue.Single().Owed.Value);

    [Fact] void should_keep_the_half_paid_chore_in_the_queue() =>
        Assert.Equal(["Vaske bilen"], Queue.Single().Unsettled.Select(completion => completion.Title.Value));

    [Fact] void should_show_it_at_what_is_left_of_it_rather_than_at_its_full_worth() =>
        Assert.Equal(20, Queue.Single().Unsettled.Single().Reward.Value);

    [Fact] void should_have_the_line_items_add_up_to_the_balance() =>
        Assert.Equal(
            Queue.Single().Owed.Value,
            Queue.Single().Unsettled.Sum(completion => completion.Reward.Value));
}
#endif
