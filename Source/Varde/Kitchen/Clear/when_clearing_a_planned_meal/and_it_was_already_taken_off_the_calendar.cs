#if DEBUG
using Varde.Kitchen.Planner;

using ClearPlan = Varde.Kitchen.Clear.Clear;

namespace Varde.Kitchen.Clear.when_clearing_a_planned_meal;

// Rejected rather than treated as a no-op. Clearing twice almost always means the parent is looking
// at a stale calendar, and answering "done" invites them to keep tapping at a screen that is not
// showing them the truth.
public class and_it_was_already_taken_off_the_calendar : Specification
{
    readonly PlanId _plan = PlanId.New();
    readonly DishId _farikal = DishId.New();
    readonly CommandScenario<ClearPlan> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_plan).ReadModel(
            new PlannedMeal(_plan, _farikal, new DateOnly(2026, 3, 12), true));
    }

    async Task Because() => _result = await _scenario.Validate(new ClearPlan(_plan));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_it_is_already_off_the_calendar() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Clear_PlanMustNotAlreadyBeCleared);
}
#endif
