#if DEBUG
using Varde.Kitchen.Make;
using Varde.Kitchen.Registry;

namespace Varde.Kitchen.Usually.for_RememberedDish.when_remembering_what_has_fallen_out_of_rotation;

// Eight weeks. A dish last made six weeks ago has not been forgotten, and a list that says otherwise
// is one nobody trusts by the second time they open it.
public class and_two_months_have_gone_by_without_it : given.a_kitchen_with_years_behind_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _lapskaus = DishId.New();
    readonly DishId _farikal = DishId.New();
    readonly DishId _fiskegrateng = DishId.New();
    readonly DishId _neverMade = DishId.New();
    RememberedDish[] _remembered = null!;

    void Establish() => Holding(
        [
            Dinner(_lapskaus, "Lapskaus", Occasion.Everyday),
            Dinner(_farikal, "Fårikål", Occasion.Weekend),
            Dinner(_fiskegrateng, "Fiskegrateng", Occasion.Everyday),
            Dinner(_neverMade, "Kålrabistappe", Occasion.Everyday),
        ],
        [
            new Making(MakingId.New(), _lapskaus, _today.AddDays(-100)),
            new Making(MakingId.New(), _farikal, _today.AddDays(-56)),
            new Making(MakingId.New(), _fiskegrateng, _today.AddDays(-55)),
        ]);

    async Task Because() => _remembered =
        [.. await RememberedDish.NotForALongTime(ReadModels, new FakeHouseholdClock(_today))];

    [Fact] void should_list_the_longest_absent_first() =>
        Assert.Equal(["Lapskaus", "Fårikål"], _remembered.Select(dish => dish.Name.Value));

    [Fact] void should_leave_out_a_dish_that_was_on_the_table_seven_weeks_ago() =>
        Assert.DoesNotContain(_remembered, dish => dish.Dish == _fiskegrateng);

    [Fact] void should_leave_out_a_dish_that_never_entered_the_rotation_at_all() =>
        Assert.DoesNotContain(_remembered, dish => dish.Dish == _neverMade);

    [Fact] void should_say_how_long_it_has_been() =>
        Assert.Equal(8, _remembered[1].WeeksSinceLastMade);
}
#endif
