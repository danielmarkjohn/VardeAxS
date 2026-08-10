#if DEBUG
using Varde.Kitchen.Planner;

using MovePlan = Varde.Kitchen.Move.Move;

namespace Varde.Kitchen.Move.when_moving_a_planned_meal;

public class and_the_new_day_has_already_gone : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly PlanId _plan = PlanId.New();
    readonly DishId _farikal = DishId.New();
    readonly CommandScenario<MovePlan> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent).WithToday(_today);

        _scenario.Given.ForEventSource(_plan).ReadModel(
            new PlannedMeal(_plan, _farikal, _today.AddDays(2)));
    }

    async Task Because() => _result = await _scenario.Validate(new MovePlan(_plan, _today.AddDays(-1)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_plan_cannot_move_into_the_past() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Move_DayMustNotBePast);
}
#endif
