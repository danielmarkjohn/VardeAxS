#if DEBUG
namespace Varde.Kitchen.Register.when_registering_a_dish;

// "The same dish" means the same name as the household says it, not as somebody happened to type it.
public class and_the_only_difference_is_a_capital_letter : Specification
{
    readonly string _name = $"Farikal {Guid.NewGuid():N}";
    readonly EventScenario _scenario = new();
    AppendResult _result = null!;

    async Task Establish() =>
        await _scenario.Given
            .ForEventSource(DishId.New())
            .Events(new DishRegistered(
                _name.ToUpperInvariant(),
                DishKind.Dinner,
                "fårekjøtt, kål",
                MainIngredient.Lamb,
                DietStyle.NotStated,
                Effort.AheadOfTime,
                Attention.MakesItself,
                Occasion.Weekend));

    async Task Because() =>
        _result = await _scenario.EventSequence.Append(
            DishId.New(),
            new DishRegistered(
                _name.ToLowerInvariant(),
                DishKind.Dinner,
                "fårekjøtt, kål",
                MainIngredient.Lamb,
                DietStyle.NotStated,
                Effort.AheadOfTime,
                Attention.MakesItself,
                Occasion.Weekend));

    [Fact] void should_treat_it_as_the_same_dish() =>
        _result.ShouldHaveConstraintViolationFor(UniqueDishNameConstraint.Name);
}
#endif
