#if DEBUG
using RegisterDish = Home.Kitchen.Register.Register;

namespace Home.Kitchen.Register.when_registering_a_dish;

public class and_it_is_a_dinner_the_household_has_made_for_years : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Execute(
        new RegisterDish(
            "Mormors fiskegrateng",
            DishKind.Dinner,
            "torsk, makaroni, hvit saus, ost",
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday | Occasion.Weekend));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_write_it_into_the_kitchen_book_with_the_tags_the_parent_confirmed() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<DishRegistered>(
            @event =>
                @event.Name.Value == "Mormors fiskegrateng" &&
                @event.Kind == DishKind.Dinner &&
                @event.Ingredients.Value == "torsk, makaroni, hvit saus, ost" &&
                @event.MainIngredients == MainIngredient.WhiteFish &&
                @event.Diet == DietStyle.NotStated &&
                @event.Effort == Effort.Ordinary &&
                @event.Attention == Attention.HandsOn &&
                @event.Occasions == (Occasion.Everyday | Occasion.Weekend));

    [Fact] async Task should_append_nothing_besides_the_registration() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
