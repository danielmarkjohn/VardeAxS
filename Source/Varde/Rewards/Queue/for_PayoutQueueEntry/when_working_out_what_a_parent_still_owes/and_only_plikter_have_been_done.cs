#if DEBUG
using Varde.Household.Members.Add;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

// A plikt is part of belonging to the household and pays nothing, so a week of them owes nothing and
// puts nobody on a parent's follow-up list. The completions are real and stay in the member's
// history; they simply are not money.
public class and_only_plikter_have_been_done : given.a_household_whose_history_is_projected
{
    readonly DateOnly _monday = new(2026, 3, 9);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Re sengen", _monday, 0),
            Did("Re sengen", _monday.AddDays(1), 0),
            Did("Re sengen", _monday.AddDays(2), 0));

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_owe_her_nothing_for_them() => Assert.Empty(Queue);
}
#endif
