#if DEBUG
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Tonight.for_DinnerTonight.when_asking_what_could_be_dinner;

// The join, end to end. The diary is many rows per dish and the shortlist wants one day, so the most
// recent making is the one that counts — a lapskaus made a year ago and again on Sunday has been on
// the table this week, not last spring.
public class and_one_of_the_soups_was_on_the_table_on_sunday : given.a_kitchen_book_and_a_diary
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _lapskaus = DishId.New();
    readonly DishId _farikal = DishId.New();
    readonly DishId _kalrabistappe = DishId.New();
    readonly DishId _fiskegrateng = DishId.New();
    DinnerTonight _tonight = null!;

    void Establish() => Holding(
        [
            Dinner(_lapskaus, "Lapskaus", Attention.MakesItself),
            Dinner(_farikal, "Fårikål", Attention.MakesItself),
            Dinner(_kalrabistappe, "Kålrabistappe", Attention.MakesItself),
            Dinner(_fiskegrateng, "Fiskegrateng", Attention.HandsOn),
        ],
        [
            MadeOn(_lapskaus, _today.AddDays(-400)),
            MadeOn(_lapskaus, _today.AddDays(-2)),
            MadeOn(_farikal, _today.AddDays(-63)),
            MadeOn(_fiskegrateng, _today.AddDays(-1)),
        ]);

    async Task Because() =>
        _tonight = await DinnerTonight.WhatMakesItself(ReadModels, new FakeHouseholdClock(_today));

    [Fact] void should_offer_the_one_that_has_been_off_the_table_longest_first() =>
        Assert.Equal(
            ["Fårikål", "Lapskaus", "Kålrabistappe"],
            _tonight.Options.Select(option => option.Name.Value));

    [Fact] void should_read_the_soup_from_its_most_recent_making_rather_than_its_first() =>
        Assert.Equal(LastHad.PlentyOfLately, _tonight.Options.ElementAt(1).LastHad);

    [Fact] void should_say_how_long_it_has_been_since_the_one_at_the_top() =>
        Assert.Equal(9, _tonight.Options.First().WeeksSinceLastMade);

    [Fact] void should_put_the_one_nobody_has_cooked_at_the_bottom() =>
        Assert.Equal(LastHad.Never, _tonight.Options.ElementAt(2).LastHad);

    [Fact] void should_count_every_dinner_in_the_book_and_not_only_the_ones_it_offers() =>
        Assert.Equal(4, _tonight.DinnersInTheBook);
}
#endif
