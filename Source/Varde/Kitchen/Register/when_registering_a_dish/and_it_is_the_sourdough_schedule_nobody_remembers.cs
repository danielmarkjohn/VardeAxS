#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// A procedure rather than a plate. The purest institutional-memory entry there is — remembered by
// nobody, written down by nobody, and exactly what the registry exists for.
public class and_it_is_the_sourdough_schedule_nobody_remembers : given.a_parent_registering_a_dish
{
    async Task Because() => Result = await Scenario.Execute(
        new RegisterDish(
            "Surdeigsmating",
            DishKind.Procedure,
            "50 g surdeig, 50 g mel, 50 g vann",
            MainIngredient.None,
            DietStyle.NotStated,
            Effort.AheadOfTime,
            Attention.MakesItself,
            Occasion.None));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_keep_the_steps_alongside_the_dinners() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<DishRegistered>(
            @event =>
                @event.Name.Value == "Surdeigsmating" &&
                @event.Kind == DishKind.Procedure &&
                @event.Ingredients.Value == "50 g surdeig, 50 g mel, 50 g vann" &&
                @event.MainIngredients == MainIngredient.None &&
                @event.Diet == DietStyle.NotStated &&
                @event.Effort == Effort.AheadOfTime &&
                @event.Attention == Attention.MakesItself &&
                @event.Occasions == Occasion.None);

    [Fact] async Task should_append_nothing_besides_the_registration() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
