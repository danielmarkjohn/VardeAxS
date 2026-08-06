#if DEBUG
using Varde.Kitchen.Planner;

using ClearPlan = Varde.Kitchen.Clear.Clear;

namespace Varde.Kitchen.Clear.when_clearing_a_planned_meal;

// Cleared rather than deleted. That the household planned fårikål three times and cooked it once is
// worth more than a calendar pretending the other two never happened.
public class and_the_household_changes_its_mind : Specification
{
    readonly PlanId _plan = PlanId.New();
    readonly DishId _farikal = DishId.New();
    readonly CommandScenario<ClearPlan> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent);

        _scenario.Given.ForEventSource(_plan).ReadModel(
            new PlannedMeal(_plan, _farikal, new DateOnly(2026, 3, 12)));
    }

    async Task Because() => _result = await _scenario.Execute(new ClearPlan(_plan));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_abandonment_on_the_plans_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<PlanCleared>(_plan, _ => true);

    [Fact] async Task should_append_nothing_besides_the_clearing() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
