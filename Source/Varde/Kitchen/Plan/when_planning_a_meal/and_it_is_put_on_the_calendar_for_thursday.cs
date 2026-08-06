#if DEBUG
using Varde.Kitchen.Registry;

using PlanMeal = Varde.Kitchen.Plan.Plan;

namespace Varde.Kitchen.Plan.when_planning_a_meal;

public class and_it_is_put_on_the_calendar_for_thursday : Specification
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

    async Task Because() => _result = await _scenario.Execute(new PlanMeal(_farikal, _today.AddDays(2)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_put_the_dish_on_the_day_it_was_meant_for() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MealPlanned>(
            @event => @event.Dish == _farikal && @event.On == _today.AddDays(2));

    [Fact] async Task should_append_nothing_besides_the_plan() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
