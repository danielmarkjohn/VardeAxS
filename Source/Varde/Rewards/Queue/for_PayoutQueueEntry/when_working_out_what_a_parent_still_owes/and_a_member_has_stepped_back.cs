#if DEBUG
using Varde.Household.Members.Add;
using Varde.Household.Members.StepBack;

namespace Varde.Rewards.Queue.for_PayoutQueueEntry.when_working_out_what_a_parent_still_owes;

public class and_a_member_has_stepped_back : given.a_household_whose_history_is_projected
{
    readonly DateOnly _saturday = new(2026, 3, 14);

    async Task Establish() =>
        await Living(
            Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Did("Vaske bilen", _saturday, 15),
            new MemberSteppedBack());

    async Task Because() => await WhatIsStillOwed();

    [Fact] void should_keep_the_member_in_the_queue() => Assert.Equal(Emily, Assert.Single(Queue).MemberId);

    [Fact] void should_keep_everything_they_are_owed() => Assert.Equal(15, Assert.Single(Queue).Owed.Value);

    [Fact] void should_keep_the_oldest_unsettled_day() => Assert.Equal(_saturday, Assert.Single(Queue).OldestUnsettledOn);
}
#endif
