#if DEBUG
namespace Varde.Kitchen.for_Balance.when_observing_what_the_household_has_been_eating;

// Four meat dinners behind the household and two more ahead of it. Counting the two that have not
// happened would put the week over the run threshold and have the app comment on a Tuesday nobody
// has lived through yet.
public class and_dinners_are_written_up_for_days_that_have_not_happened_yet : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-14), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-13), MainIngredient.OilyFish),
        MeatFree(_today.AddDays(-12)),
        Dinner(_today.AddDays(-11), MainIngredient.WhiteFish),
        MeatFree(_today.AddDays(-10)),
        Dinner(_today.AddDays(-6), MainIngredient.Beef),
        Dinner(_today.AddDays(-5), MainIngredient.Pork),
        Dinner(_today.AddDays(-4), MainIngredient.Chicken),
        Dinner(_today.AddDays(-3), MainIngredient.Lamb),
        Dinner(_today, MainIngredient.OilyFish),
        Dinner(_today.AddDays(1), MainIngredient.Beef),
        Dinner(_today.AddDays(2), MainIngredient.Pork),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_speak_only_of_meals_that_have_actually_been_eaten() =>
        Assert.Empty(_observations);
}
#endif
