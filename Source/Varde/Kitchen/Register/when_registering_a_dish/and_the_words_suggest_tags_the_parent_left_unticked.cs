#if DEBUG
using RegisterDish = Varde.Kitchen.Register.Register;

namespace Varde.Kitchen.Register.when_registering_a_dish;

// The name and the note say white fish loudly enough that the suggester proposes it, and the parent
// submitted the form without ticking anything. What is written down is what they confirmed: a
// suggestion is proposed, never applied, and there is no path by which the table can reach a dish.
public class and_the_words_suggest_tags_the_parent_left_unticked : given.a_parent_registering_a_dish
{
    TagSuggestion _wouldHaveProposed = null!;

    void Establish() => _wouldHaveProposed = TagSuggester.Suggest("Torskefilet", "500 g torsk, poteter");

    async Task Because() => Result = await Scenario.Execute(
        new RegisterDish(
            "Torskefilet",
            DishKind.Dinner,
            "500 g torsk, poteter",
            MainIngredient.None,
            DietStyle.NotStated,
            Effort.Unspecified,
            Attention.Unspecified,
            Occasion.None));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] void should_have_had_something_to_propose() =>
        Assert.Equal(MainIngredient.WhiteFish, _wouldHaveProposed.MainIngredients);

    [Fact] async Task should_write_down_only_what_the_parent_confirmed() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<DishRegistered>(
            @event =>
                @event.Name.Value == "Torskefilet" &&
                @event.MainIngredients == MainIngredient.None &&
                @event.Diet == DietStyle.NotStated &&
                @event.Effort == Effort.Unspecified &&
                @event.Attention == Attention.Unspecified &&
                @event.Occasions == Occasion.None);

    [Fact] async Task should_append_nothing_besides_the_registration() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
