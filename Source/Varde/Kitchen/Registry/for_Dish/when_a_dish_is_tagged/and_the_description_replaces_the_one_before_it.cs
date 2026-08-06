#if DEBUG
using Varde.Kitchen.Register;
using Varde.Kitchen.Tag;

namespace Varde.Kitchen.Registry.for_Dish.when_a_dish_is_tagged;

// Tags arrive as a replacement rather than a delta, so an axis the parent cleared comes back unset
// rather than keeping what it used to say. The name, the kind and the note are not tags and stay put.
public class and_the_description_replaces_the_one_before_it : Specification
{
    readonly DishId _lapskaus = DishId.New();
    ReadModelScenario<Dish> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_lapskaus)
            .Events(
                new DishRegistered(
                    "Lapskaus",
                    DishKind.Dinner,
                    "kjøtt, potet, gulrot, kålrot",
                    MainIngredient.Beef,
                    DietStyle.NotStated,
                    Effort.Ordinary,
                    Attention.HandsOn,
                    Occasion.Everyday),
                new DishTagged(
                    MainIngredient.Pork,
                    DietStyle.NotStated,
                    Effort.AheadOfTime,
                    Attention.MakesItself,
                    Occasion.None));

    [Fact] void should_take_the_protein_the_household_settled_on() =>
        Assert.Equal(MainIngredient.Pork, _scenario.Instance!.MainIngredients);

    [Fact] void should_take_the_diet_it_was_last_given() =>
        Assert.Equal(DietStyle.NotStated, _scenario.Instance!.Diet);

    [Fact] void should_take_the_effort_it_was_last_given() =>
        Assert.Equal(Effort.AheadOfTime, _scenario.Instance!.Effort);

    [Fact] void should_take_the_attention_it_was_last_given() =>
        Assert.Equal(Attention.MakesItself, _scenario.Instance!.Attention);

    [Fact] void should_let_an_occasion_be_cleared_rather_than_kept() =>
        Assert.Equal(Occasion.None, _scenario.Instance!.Occasions);

    [Fact] void should_stand_on_the_dishs_own_id() => Assert.Equal(_lapskaus, _scenario.Instance!.Id);

    [Fact] void should_keep_what_the_household_calls_it() =>
        Assert.Equal("Lapskaus", _scenario.Instance!.Name.Value);

    [Fact] void should_keep_the_kind_it_was_registered_as() =>
        Assert.Equal(DishKind.Dinner, _scenario.Instance!.Kind);

    [Fact] void should_keep_what_goes_in_it() =>
        Assert.Equal("kjøtt, potet, gulrot, kålrot", _scenario.Instance!.Ingredients.Value);
}
#endif
