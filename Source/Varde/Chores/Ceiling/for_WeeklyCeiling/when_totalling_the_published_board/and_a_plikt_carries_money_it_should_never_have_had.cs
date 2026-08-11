#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// Only an Oppdrag can carry money. DefineValidator refuses a Plikt with a reward, so this is the
// chore defined before that rule existed or converted afterwards — the case UnlockLadder.RewardFor
// exists to catch at the moment of payment. The ceiling goes through the same function rather than
// reading the definition, so a household is never quoted a figure it cannot actually spend.
public class and_a_plikt_carries_money_it_should_never_have_had : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1));
        Published(
            Plikt("Re sengen", 30, Weekdays.EveryDay),
            Oppdrag("Vaske bilen", 30, Weekdays.Saturday));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_pay_nothing_for_the_plikt() =>
        Assert.Equal(30, _ceiling.Now.Value);

    [Fact] void should_count_only_the_oppdrag() =>
        Assert.Equal(1, _ceiling.PayingChores);
}
#endif
