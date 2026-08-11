#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// Naming an assignee answers "whose job is this", which settles how many times it can be earned even
// though it is a different question from "how many of these jobs are there". Nobody else's board
// carries the card, so nobody else can be paid for it.
public class and_a_chore_belongs_to_one_member : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1), (Oliver, 1));
        Published(Oppdrag("Vaske bilen", 30, Weekdays.Saturday, assignedTo: Emily));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_count_it_once_however_many_people_live_here() =>
        Assert.Equal(30, _ceiling.Now.Value);

    [Fact] void should_report_it_as_one_chore() =>
        Assert.Equal(1, _ceiling.PayingChores);
}
#endif
