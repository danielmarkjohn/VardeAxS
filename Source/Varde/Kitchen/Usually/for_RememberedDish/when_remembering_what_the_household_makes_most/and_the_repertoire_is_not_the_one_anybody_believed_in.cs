#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually.for_RememberedDish.when_remembering_what_the_household_makes_most;

// Useful as a mirror, and useful precisely because nobody keeps count.
public class and_the_repertoire_is_not_the_one_anybody_believed_in : given.a_kitchen_with_years_behind_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _tacos = DishId.New();
    readonly DishId _farikal = DishId.New();
    readonly DishId _neverMade = DishId.New();
    RememberedDish[] _remembered = null!;

    void Establish() => Holding(
        [
            Dinner(_tacos, "Fredagstaco", Occasion.Weekend),
            Dinner(_farikal, "Fårikål", Occasion.Weekend),
            Dinner(_neverMade, "Kålrabistappe", Occasion.Everyday),
        ],
        [
            .. Enumerable.Range(1, 5).Select(week =>
                new Making(MakingId.New(), _tacos, _today.AddDays(-7 * week))),
            .. Enumerable.Range(1, 2).Select(week =>
                new Making(MakingId.New(), _farikal, _today.AddDays(-14 * week))),
        ]);

    async Task Because() => _remembered =
        [.. await RememberedDish.MostOften(ReadModels, new FakeHouseholdClock(_today))];

    [Fact] void should_put_the_dish_with_the_most_behind_it_first() =>
        Assert.Equal(["Fredagstaco", "Fårikål"], _remembered.Select(dish => dish.Name.Value));

    [Fact] void should_count_every_time_each_one_was_made() =>
        Assert.Equal([5, 2], _remembered.Select(dish => dish.TimesMade));

    [Fact] void should_show_when_each_was_last_on_the_table() =>
        Assert.Equal(
            [_today.AddDays(-7), _today.AddDays(-14)],
            _remembered.Select(dish => dish.LastMadeOn));

    [Fact] void should_leave_out_a_dish_the_household_has_never_actually_made() =>
        Assert.DoesNotContain(_remembered, dish => dish.Dish == _neverMade);
}
#endif
