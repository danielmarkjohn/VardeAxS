#if DEBUG
using PlanMeal = Varde.Kitchen.Plan.Plan;

namespace Varde.Kitchen.Plan.when_planning_a_meal;

// What holds the awkward selector in PlanValidator in place. A payload that omits the dish leaves
// the concept null, and RuleFor(c => c.Dish.Value) would dereference it before any rule ran — the
// request would throw out of the validator rather than come back as a rejection (analyzer ARC0013).
//
// The authored message IS reachable here, and that is worth stating because it is not the general
// case. Dish is this command's event source id, and a null one still reaches the validator, so
// Plan_DishMustExist answers. A null concept that is *not* the key — PayOut's Amount, MarkRead's
// NotificationId, AddStep's two halves — is intercepted by Arc before the validator runs and never
// reaches the rule at all; those specs pin only the reason, and each says why.
public class and_no_dish_is_named_at_all : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly CommandScenario<PlanMeal> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent).WithToday(_today);

    async Task Because() => _result = await _scenario.Validate(new PlanMeal(null!, _today.AddDays(2)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();

    [Fact] void should_say_the_dish_is_not_in_the_book() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Plan_DishMustExist);
}
#endif
