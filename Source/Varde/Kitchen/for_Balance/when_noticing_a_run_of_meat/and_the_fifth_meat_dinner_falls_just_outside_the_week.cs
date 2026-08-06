#if DEBUG
namespace Varde.Kitchen.for_Balance.when_noticing_a_run_of_meat;

// Five meat dinners in a row, but the first of them is an eighth day back. "Lately" is a rolling
// seven days, and the eighth is not part of it.
public class and_the_fifth_meat_dinner_falls_just_outside_the_week : given.a_household_that_has_been_eating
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
        Dinner(_today.AddDays(-7), MainIngredient.Beef),
        Dinner(_today.AddDays(-6), MainIngredient.Pork),
        Dinner(_today.AddDays(-5), MainIngredient.Chicken),
        Dinner(_today.AddDays(-4), MainIngredient.Lamb),
        Dinner(_today.AddDays(-3), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_count_only_the_last_seven_days() => Assert.Empty(_observations);
}
#endif
