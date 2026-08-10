#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// The breakdown explains a number, so anything worth nothing has no place in it. A plikt listed at
// 0 kr among the chores a parent is about to pay for reads as work that was not paid for, which is
// the opposite of what the distinction is for.
public class and_a_plikt_sits_between_two_paid_jobs : given.a_household_whose_history_is_projected
{
    readonly DateOnly _saturday = new(2026, 3, 7);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Sortere sokker", _saturday, 30),
            Did("Re sengen", _saturday.AddDays(1), 0),
            Did("Vaske bilen", _saturday.AddDays(2), 40));

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_owe_only_what_the_paid_jobs_were_worth() =>
        Assert.Equal(70, Queue.Single().Owed.Value);

    [Fact] void should_list_the_paid_jobs_oldest_first_and_leave_the_plikt_out() =>
        Assert.Equal(
            ["Sortere sokker", "Vaske bilen"],
            Queue.Single().Unsettled.Select(completion => completion.Title.Value));

    [Fact] void should_date_the_wait_from_the_oldest_paid_job() =>
        Assert.Equal(_saturday, Queue.Single().OldestUnsettledOn);
}
#endif
