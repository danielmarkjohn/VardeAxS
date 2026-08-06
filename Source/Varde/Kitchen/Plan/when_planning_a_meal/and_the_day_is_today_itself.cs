#if DEBUG
using Varde.Kitchen.Registry;

using PlanMeal = Varde.Kitchen.Plan.Plan;

namespace Varde.Kitchen.Plan.when_planning_a_meal;

// Deciding at four o'clock what tonight is going to be is planning, and it is most of how a
// household actually uses a meal planner.
public class and_the_day_is_today_itself : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _tacos = DishId.New();
    readonly CommandScenario<PlanMeal> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsRole(MemberRole.Parent).WithToday(_today);

        _scenario.Given.ForEventSource(_tacos).ReadModel(
            new Dish(
                _tacos,
                "Fredagstaco",
                DishKind.Dinner,
                "kjøttdeig, lomper, mais",
                MainIngredient.Beef,
                DietStyle.NotStated,
                Effort.QuickFix,
                Attention.HandsOn,
                Occasion.Weekend));
    }

    async Task Because() => _result = await _scenario.Execute(new PlanMeal(_tacos, _today));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_put_it_on_the_calendar_for_tonight() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MealPlanned>(
            @event => @event.Dish == _tacos && @event.On == _today);

    [Fact] async Task should_append_nothing_besides_the_plan() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
