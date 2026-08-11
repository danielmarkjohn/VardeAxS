#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// There is exactly one dishwasher. The card is on everybody's board, but CompleteValidator's
// shared-work rule pays for it once a day, so summing it once per member would invent kroner the
// household can never be asked for.
public class and_one_job_is_shared_by_the_whole_household : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1), (Oliver, 1));
        Published(Oppdrag("Tømme oppvaskmaskinen", 20, Weekdays.EveryDay, isSharedWork: true));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_count_the_one_job_once_however_many_people_can_see_it() =>
        Assert.Equal(140, _ceiling.Now.Value);

    [Fact] void should_count_it_once_when_everything_is_unlocked_too() =>
        Assert.Equal(140, _ceiling.WhenFullyUnlocked.Value);
}
#endif
