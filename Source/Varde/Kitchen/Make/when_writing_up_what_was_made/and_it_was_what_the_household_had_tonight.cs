#if DEBUG
using Varde.Kitchen.Registry;

using MakeDish = Varde.Kitchen.Make.Make;

namespace Varde.Kitchen.Make.when_writing_up_what_was_made;

// The half of the plan/reality split that everything downstream reads, and the only one that
// reaches the balance engine.
public class and_it_was_what_the_household_had_tonight : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _farikal = DishId.New();
    readonly CommandScenario<MakeDish> _scenario = new();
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

    async Task Because() => _result = await _scenario.Execute(new MakeDish(_farikal, _today));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_write_the_day_and_the_dish_into_the_diary() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<DishMade>(
            @event => @event.Dish == _farikal && @event.On == _today);

    [Fact] async Task should_append_nothing_besides_the_making() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
