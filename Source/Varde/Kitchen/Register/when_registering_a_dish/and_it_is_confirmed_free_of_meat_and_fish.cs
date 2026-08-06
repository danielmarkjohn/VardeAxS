#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// A diet is allowed precisely when no animal protein sits beside it, and it is what stops the
// balance engine reading an undescribed dinner as a meat-free one.
public class and_it_is_confirmed_free_of_meat_and_fish : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Execute(
        new RegisterDish(
            "Linsegryte",
            DishKind.Dinner,
            "røde linser, kokosmelk, karri",
            MainIngredient.None,
            DietStyle.Vegan,
            Effort.QuickFix,
            Attention.MakesItself,
            Occasion.Everyday));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_claim_the_parent_made_about_it() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<DishRegistered>(
            @event =>
                @event.Name.Value == "Linsegryte" &&
                @event.Kind == DishKind.Dinner &&
                @event.Ingredients.Value == "røde linser, kokosmelk, karri" &&
                @event.MainIngredients == MainIngredient.None &&
                @event.Diet == DietStyle.Vegan &&
                @event.Effort == Effort.QuickFix &&
                @event.Attention == Attention.MakesItself &&
                @event.Occasions == Occasion.Everyday);

    [Fact] async Task should_append_nothing_besides_the_registration() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
