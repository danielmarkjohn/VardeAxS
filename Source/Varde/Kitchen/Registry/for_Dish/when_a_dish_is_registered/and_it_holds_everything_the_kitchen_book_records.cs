#if DEBUG
using Varde.Kitchen.Register;

namespace Varde.Kitchen.Registry.for_Dish.when_a_dish_is_registered;

public class and_it_holds_everything_the_kitchen_book_records : Specification
{
    readonly DishId _fiskegrateng = DishId.New();
    ReadModelScenario<Dish> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_fiskegrateng)
            .Events(new DishRegistered(
                "Mormors fiskegrateng",
                DishKind.Dinner,
                "torsk, makaroni, hvit saus, ost",
                MainIngredient.WhiteFish,
                DietStyle.NotStated,
                Effort.Ordinary,
                Attention.HandsOn,
                Occasion.Everyday));

    [Fact] void should_stand_on_the_dishs_own_id() => Assert.Equal(_fiskegrateng, _scenario.Instance!.Id);

    [Fact] void should_show_what_the_household_calls_it() =>
        Assert.Equal("Mormors fiskegrateng", _scenario.Instance!.Name.Value);

    [Fact] void should_show_that_it_is_a_dinner() => Assert.Equal(DishKind.Dinner, _scenario.Instance!.Kind);

    [Fact] void should_show_what_goes_in_it() =>
        Assert.Equal("torsk, makaroni, hvit saus, ost", _scenario.Instance!.Ingredients.Value);

    [Fact] void should_show_what_it_is_built_on() =>
        Assert.Equal(MainIngredient.WhiteFish, _scenario.Instance!.MainIngredients);

    [Fact] void should_show_that_nobody_has_claimed_it_is_meat_free() =>
        Assert.Equal(DietStyle.NotStated, _scenario.Instance!.Diet);

    [Fact] void should_show_how_much_work_it_is() => Assert.Equal(Effort.Ordinary, _scenario.Instance!.Effort);

    [Fact] void should_show_that_it_needs_tending() =>
        Assert.Equal(Attention.HandsOn, _scenario.Instance!.Attention);

    [Fact] void should_show_when_it_suits() => Assert.Equal(Occasion.Everyday, _scenario.Instance!.Occasions);
}
#endif
