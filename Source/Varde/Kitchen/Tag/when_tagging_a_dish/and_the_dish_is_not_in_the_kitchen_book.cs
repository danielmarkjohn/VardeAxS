#if DEBUG
using TagDish = Varde.Kitchen.Tag.Tag;

namespace Varde.Kitchen.Tag.when_tagging_a_dish;

public class and_the_dish_is_not_in_the_kitchen_book : Specification
{
    readonly CommandScenario<TagDish> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() => _result = await _scenario.Validate(
        new TagDish(
            DishId.New(),
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_dish_is_not_in_the_book() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Tag_DishMustExist);
}
#endif
