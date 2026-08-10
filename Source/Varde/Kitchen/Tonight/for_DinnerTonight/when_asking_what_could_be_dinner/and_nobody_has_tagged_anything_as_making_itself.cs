#if DEBUG
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Tonight.for_DinnerTonight.when_asking_what_could_be_dinner;

// The state every household starts in, and the reason the read model carries a count beside the
// list. An empty shortlist has two completely different meanings — the book is empty, or the book
// has dinners in it that nobody has described yet — and they want opposite words on the screen. Both
// are statements about the record; neither is a statement about the family.
public class and_nobody_has_tagged_anything_as_making_itself : given.a_kitchen_book_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _kjottkaker = DishId.New();
    readonly DishId _fiskegrateng = DishId.New();
    DinnerTonight _tonight = null!;

    void Establish() => Holding(
        [
            Dinner(_kjottkaker, "Kjøttkaker", Attention.Unspecified),
            Dinner(_fiskegrateng, "Fiskegrateng", Attention.HandsOn),
        ],
        [MadeOn(_kjottkaker, _today.AddDays(-40))]);

    async Task Because() =>
        _tonight = await DinnerTonight.WhatMakesItself(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_offer_nothing() => Assert.Empty(_tonight.Options);

    [Fact] void should_say_the_book_has_dinners_in_it_all_the_same() =>
        Assert.Equal(2, _tonight.DinnersInTheBook);

    [Fact] void should_answer_for_the_households_own_day() => Assert.Equal(_today, _tonight.On);
}
#endif
