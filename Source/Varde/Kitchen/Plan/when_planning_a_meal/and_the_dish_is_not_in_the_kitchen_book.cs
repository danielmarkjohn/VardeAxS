#if DEBUG
using PlanMeal = Varde.Kitchen.Plan.Plan;

namespace Varde.Kitchen.Plan.when_planning_a_meal;

public class and_the_dish_is_not_in_the_kitchen_book : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly CommandScenario<PlanMeal> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsRole(MemberRole.Parent).WithToday(_today);

    async Task Because() => _result = await _scenario.Validate(new PlanMeal(DishId.New(), _today.AddDays(2)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_dish_is_not_in_the_book() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Plan_DishMustExist);
}
#endif
