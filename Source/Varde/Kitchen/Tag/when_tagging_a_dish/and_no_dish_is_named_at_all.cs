#if DEBUG
using TagDish = Varde.Kitchen.Tag.Tag;

namespace Varde.Kitchen.Tag.when_tagging_a_dish;

// A payload that leaves the dish out must come back as a rejection rather than as an exception out
// of the validator.
public class and_no_dish_is_named_at_all : Specification
{
    readonly CommandScenario<TagDish> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() => _result = await _scenario.Validate(
        new TagDish(
            null!,
            MainIngredient.WhiteFish,
            DietStyle.NotStated,
            Effort.Ordinary,
            Attention.HandsOn,
            Occasion.Everyday));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();
}
#endif
