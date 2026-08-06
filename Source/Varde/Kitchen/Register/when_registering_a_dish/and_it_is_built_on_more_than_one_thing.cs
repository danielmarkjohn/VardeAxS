#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// A dish genuinely has more than one protein and suits more than one time of year, and both tag
// axes are flags for exactly that reason.
public class and_it_is_built_on_more_than_one_thing : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Execute(
        new RegisterDish(
            "Fiskesuppe med laks og torsk",
            DishKind.Dinner,
            "laks, torsk, purre, fløte",
            MainIngredient.Fish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.MakesItself,
            Occasion.Holidays));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_keep_every_protein_and_every_occasion_the_parent_ticked() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<DishRegistered>(
            @event =>
                @event.Name.Value == "Fiskesuppe med laks og torsk" &&
                @event.Kind == DishKind.Dinner &&
                @event.Ingredients.Value == "laks, torsk, purre, fløte" &&
                @event.MainIngredients.Includes(MainIngredient.WhiteFish) &&
                @event.MainIngredients.Includes(MainIngredient.OilyFish) &&
                @event.Diet == DietStyle.NotStated &&
                @event.Effort == Effort.Ordinary &&
                @event.Attention == Attention.MakesItself &&
                @event.Occasions.Includes(Occasion.Christmas) &&
                @event.Occasions.Includes(Occasion.Easter) &&
                @event.Occasions.Includes(Occasion.SeventeenthOfMay));

    [Fact] async Task should_append_nothing_besides_the_registration() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
