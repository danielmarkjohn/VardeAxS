#if DEBUG
using Varde.Kitchen.Registry;

using MakeDish = Varde.Kitchen.Make.Make;

namespace Varde.Kitchen.Make.when_writing_up_what_was_made;

public class and_nobody_got_round_to_writing_it_up_until_the_day_after : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly DishId _tacos = DishId.New();
    readonly CommandScenario<MakeDish> _scenario = new();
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

    async Task Because() => _result = await _scenario.Execute(new MakeDish(_tacos, _today.AddDays(-1)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_day_it_was_actually_eaten_on() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<DishMade>(
            @event => @event.Dish == _tacos && @event.On == _today.AddDays(-1));

    [Fact] async Task should_append_nothing_besides_the_making() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
