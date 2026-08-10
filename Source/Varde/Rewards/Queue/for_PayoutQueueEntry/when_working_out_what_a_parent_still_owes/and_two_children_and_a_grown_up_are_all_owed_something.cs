#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// Role, then name — the order MemberProfile.Everyone uses, and never the amount owed. The three
// balances here are deliberately chosen so that no sort by money reproduces the expected order:
// ninety, ten and fifty come back in that sequence and in no other. Ascending, descending and
// longest-waiting all disagree with it, so any of those mutations turns this file red.
//
// The whole household is on one screen under a single confirm, which is what makes the sort key a
// statement about the people in it rather than a worklist priority.
public class and_two_children_and_a_grown_up_are_all_owed_something : given.a_household_whose_history_is_projected
{
    readonly MemberId _herBrother = MemberId.New();
    readonly MemberId _theirMother = MemberId.New();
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

        await Living(
            _theirMother,
            new MemberJoinedHousehold("Mamma", "owl", MemberRole.Parent, "hashed:9999"),
            Did("Klippe plenen", _saturday.AddDays(7), 50));
    }

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_chase_all_three_of_them() => Assert.Equal(3, Queue.Count());

    [Fact] void should_list_the_children_first_and_then_by_name() =>
        Assert.Equal(["Emily", "Oskar", "Mamma"], Queue.Select(entry => entry.Name.Value));

    [Fact] void should_leave_the_biggest_debt_wherever_the_name_order_puts_it() =>
        Assert.Equal([90, 10, 50], Queue.Select(entry => entry.Owed.Value));

    [Fact] void should_still_record_how_long_each_of_them_has_been_waiting() =>
        Assert.Equal(
            [_saturday.AddDays(14), _saturday, _saturday.AddDays(7)],
            Queue.Select(entry => entry.OldestUnsettledOn));
}
#endif
