#if DEBUG
namespace Varde.Kitchen.Register.when_registering_a_dish;

// Two entries called Fiskegrateng split the history of one dish in half, which costs the registry the
// only thing it is for. The kernel refuses the duplicate at append time, so the rule holds even when
// two parents add the same dish at once.
public class and_another_dish_already_goes_by_that_name : Specification
{
    readonly DishName _name = $"Fiskegrateng {Guid.NewGuid():N}";
    readonly EventScenario _scenario = new();
    AppendResult _result = null!;

    async Task Establish() =>
        await _scenario.Given
            .ForEventSource(DishId.New())
            .Events(new DishRegistered(
                _name,
                DishKind.Dinner,
                "torsk, makaroni",
                MainIngredient.WhiteFish,
                DietStyle.NotStated,
                Effort.Ordinary,
                Attention.HandsOn,
                Occasion.Everyday));

    async Task Because() =>
        _result = await _scenario.EventSequence.Append(
            DishId.New(),
            new DishRegistered(
                _name,
                DishKind.Dinner,
                "sei, poteter",
                MainIngredient.WhiteFish,
                DietStyle.NotStated,
                Effort.QuickFix,
                Attention.HandsOn,
                Occasion.Weekend));

    [Fact] void should_refuse_to_split_one_dish_in_two() =>
        _result.ShouldHaveConstraintViolationFor(UniqueDishNameConstraint.Name);
}
#endif
