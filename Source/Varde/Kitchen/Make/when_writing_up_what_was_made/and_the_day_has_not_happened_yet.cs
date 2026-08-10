#if DEBUG
using Varde.Kitchen.Registry;

using MakeDish = Varde.Kitchen.Make.Make;

namespace Varde.Kitchen.Make.when_writing_up_what_was_made;

// A making dated tomorrow is a plan wearing the wrong hat, and letting one through would put an
// intention into the only input the balance engine has.
public class and_the_day_has_not_happened_yet : Specification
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

    async Task Because() => _result = await _scenario.Validate(new MakeDish(_farikal, _today.AddDays(1)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_day_is_still_ahead() =>
        _result.ShouldHaveValidationErrorFor(KitchenMessages.Make_DayMustNotBeFuture);
}
#endif
