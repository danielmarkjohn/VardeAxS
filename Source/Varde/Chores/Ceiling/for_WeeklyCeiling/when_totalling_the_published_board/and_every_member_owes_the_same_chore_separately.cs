#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// ⚠ The spec that makes this a ceiling rather than a guess. Not-shared is the DEFAULT for a new
// chore: every member owes it separately and every member is paid for their own, which is exactly
// why CompleteValidator keeps two once-a-day rules instead of one. Counting an open chore once would
// halve this household's figure and quarter a bigger one — and a ceiling the household can exceed is
// worse than no ceiling, because it is believed.
public class and_every_member_owes_the_same_chore_separately : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1), (Oliver, 1));
        Published(Oppdrag("Pusse skoene sine", 10, Weekdays.Saturday));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_count_the_chore_once_for_each_member_who_can_take_it() =>
        Assert.Equal(20, _ceiling.Now.Value);

    [Fact] void should_still_report_it_as_one_chore() =>
        Assert.Equal(1, _ceiling.PayingChores);
}
#endif
