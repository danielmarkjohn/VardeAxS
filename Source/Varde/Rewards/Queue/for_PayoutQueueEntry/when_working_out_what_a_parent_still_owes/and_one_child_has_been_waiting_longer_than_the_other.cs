#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// Longest-waiting first, not largest-owed first. The queue exists because the app deliberately does
// not move money, so it is the only thing standing between a child earning something and receiving
// it — and the promise that breaks first is the oldest one, whatever it is worth.
public class and_one_child_has_been_waiting_longer_than_the_other : given.a_household_whose_history_is_projected
{
    readonly MemberId _herBrother = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 7);

    async Task Establish()
    {
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Vaske bilen", _saturday.AddDays(14), 90));

        await Living(
            _herBrother,
            new MemberJoinedHousehold("Oskar", "bear", MemberRole.Child, "hashed:4321"),
            Did("Sortere sokker", _saturday, 10));
    }

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_chase_both_of_them() => Assert.Equal(2, Queue.Count());

    [Fact] void should_put_the_one_who_has_waited_longest_at_the_top() =>
        Assert.Equal(["Oskar", "Emily"], Queue.Select(entry => entry.Name.Value));

    [Fact] void should_owe_each_of_them_what_their_own_work_was_worth() =>
        Assert.Equal([10, 90], Queue.Select(entry => entry.Owed.Value));
}
#endif
