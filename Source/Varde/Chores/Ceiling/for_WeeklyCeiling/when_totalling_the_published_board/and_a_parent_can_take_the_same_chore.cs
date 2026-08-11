#if DEBUG
namespace Varde.Chores.Ceiling.for_WeeklyCeiling.when_totalling_the_published_board;

// ⚠ Parents do chores too — it is what makes it a family board — and Complete names all three roles,
// so an open chore is on an adult's board and really would pay them. Counting only the children
// would give a smaller, more comfortable-looking figure that one adult tapping one card exceeds, and
// a bound may not be wrong in that direction.
//
// The seeded household hides this: it has one child and two adults, so a formula that counted only
// children would report a third of the truth on every screenshot this project has ever taken and
// still look plausible. This spec is where that gets decided instead.
public class and_a_parent_can_take_the_same_chore : given.a_household_that_publishes_work
{
    WeeklyCeiling _ceiling = null!;

    void Establish()
    {
        LivingHere((Emily, 1, MemberRole.Child), (Oliver, 1, MemberRole.Parent));
        Published(Oppdrag("Pusse skoene sine", 10, Weekdays.Saturday));
    }

    async Task Because() => _ceiling = await WhatTheBoardCanPay();

    [Fact] void should_count_the_adult_as_somebody_who_could_earn_it() =>
        Assert.Equal(20, _ceiling.Now.Value);
}
#endif
