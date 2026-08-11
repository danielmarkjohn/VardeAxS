#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// The chore is still on the board and still carries money, but the member it was given to is no
// longer in the roster, so it is on nobody's board and nobody can be paid for it. Counting it once
// "because somebody could pick it up" would be the app inventing a member.
public class and_a_chore_belongs_to_somebody_who_has_left : given.a_household_that_publishes_work
{
    readonly MemberId _whoHasLeft = MemberId.New();

    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1));
        Published(Oppdrag("Vaske bilen", 30, Weekdays.Saturday, assignedTo: _whoHasLeft));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_pay_nothing_for_work_nobody_owes() =>
        Assert.Equal(0, _ceiling.Now.Value);

    [Fact] void should_promise_nothing_once_everything_is_unlocked_either() =>
        Assert.Equal(0, _ceiling.WhenFullyUnlocked.Value);

    [Fact] void should_not_call_it_locked() =>
        Assert.Equal(0, _ceiling.LockedChores);
}
#endif
