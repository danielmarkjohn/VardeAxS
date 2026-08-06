#if DEBUG
using Varde.Kitchen.Planner;

using MovePlan = Varde.Kitchen.Move.Move;

namespace Varde.Kitchen.Move.when_moving_a_planned_meal;

// A move rather than a clear-and-replan, so the plan keeps its identity. It is the same decision on
// a different day.
public class and_thursdays_dinner_slips_to_saturday : Specification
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

    async Task Because() => _result = await _scenario.Execute(new MovePlan(_plan, _today.AddDays(4)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_new_day_on_the_plans_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<PlanMoved>(
            _plan,
            @event => @event.On == _today.AddDays(4));

    [Fact] async Task should_append_nothing_besides_the_move() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
