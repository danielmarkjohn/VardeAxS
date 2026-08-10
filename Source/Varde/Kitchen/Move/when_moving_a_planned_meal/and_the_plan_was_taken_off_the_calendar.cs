#if DEBUG
using Varde.Kitchen.Planner;

using MovePlan = Varde.Kitchen.Move.Move;

namespace Varde.Kitchen.Move.when_moving_a_planned_meal;

public class and_the_plan_was_taken_off_the_calendar : Specification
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
            new PlannedMeal(_plan, _farikal, _today.AddDays(2), true));
    }

    async Task Because() => _result = await _scenario.Validate(new MovePlan(_plan, _today.AddDays(4)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_a_cleared_plan_cannot_be_moved() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Move_PlanMustNotBeCleared);
}
#endif
