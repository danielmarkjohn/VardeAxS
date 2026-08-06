#if DEBUG
namespace Varde.Kitchen.for_Balance.when_observing_what_the_household_has_been_eating;

// Fish twice, meat-free twice, meat the rest — the week a Norwegian household actually has. The
// governing constraint on every threshold in the engine is that this week is silent.
public class and_the_week_has_been_an_ordinary_one : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 11);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-16), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-14), MainIngredient.Chicken),
        MeatFree(_today.AddDays(-12)),
        Dinner(_today.AddDays(-11), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-9), MainIngredient.Beef),
        Dinner(_today.AddDays(-7), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-5), MainIngredient.Pork),
        MeatFree(_today.AddDays(-4)),
        Dinner(_today.AddDays(-2), MainIngredient.WhiteFish),
        Dinner(_today, MainIngredient.Chicken),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_have_nothing_to_say_about_it() => Assert.Empty(_observations);
}
#endif
