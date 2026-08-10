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

    [Fact] void should_say_the_dish_is_not_in_the_book() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Tag_DishMustExist);

    // The point of the awkward RuleFor(command => command) form in TagValidator: an omitted concept
    // has to come back as a rule's answer, not as the validator falling over.
    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();
}
#endif
