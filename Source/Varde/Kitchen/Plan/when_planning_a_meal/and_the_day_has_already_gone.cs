#if DEBUG
using Varde.Kitchen.Registry;

using PlanMeal = Varde.Kitchen.Plan.Plan;

namespace Varde.Kitchen.Plan.when_planning_a_meal;

// Planning a day that has gone is not planning. Writing up what actually happened is what Make is
// for, and it is a different fact.
public class and_the_day_has_already_gone : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _farikal = DishId.New();
    readonly CommandScenario<PlanMeal> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent).WithToday(_today);

        _scenario.Given.ForEventSource(_farikal).ReadModel(
            new Dish(
                _farikal,
                "Fårikål",
                DishKind.Dinner,
                "fårekjøtt, kål, pepper",
                MainIngredient.Lamb,
                DietStyle.NotStated,
                Effort.AheadOfTime,
                Attention.MakesItself,
                Occasion.Weekend));
    }

    async Task Because() => _result = await _scenario.Validate(new PlanMeal(_farikal, _today.AddDays(-1)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_meal_cannot_be_planned_into_the_past() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Plan_DayMustNotBePast);
}
#endif
