#if DEBUG
namespace Varde.Kitchen.Tonight.for_DinnerTonight.when_asking_what_could_be_dinner;

// The other empty, and the one that wants the other sentence. Nothing is written down at all, so the
// answer is not "nothing makes itself" — it is that the book has not been started.
public class and_the_kitchen_book_is_empty : given.a_kitchen_book_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 10);
    DinnerTonight _tonight = null!;

    void Establish() => Holding([], []);

    async Task Because() =>
        _tonight = await DinnerTonight.WhatMakesItself(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_offer_nothing() => Assert.Empty(_tonight.Options);

    [Fact] void should_say_there_are_no_dinners_in_the_book_at_all() =>
        Assert.Equal(0, _tonight.DinnersInTheBook);
}
#endif
