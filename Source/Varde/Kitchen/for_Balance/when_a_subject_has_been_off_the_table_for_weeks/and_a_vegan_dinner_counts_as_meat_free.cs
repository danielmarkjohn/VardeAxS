#if DEBUG
namespace Varde.Kitchen.for_Balance.when_a_subject_has_been_off_the_table_for_weeks;

// The same three-week gap as its sibling, with a vegan dinner four days ago closing it. Vegan is the
// stricter claim of the two, so it has to satisfy the looser one.
public class and_a_vegan_dinner_counts_as_meat_free : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        MeatFree(_today.AddDays(-21)),
        Dinner(_today.AddDays(-19), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-17), MainIngredient.Chicken),
        Dinner(_today.AddDays(-15), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-13), MainIngredient.Beef),
        Dinner(_today.AddDays(-11), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-9), MainIngredient.Pork),
        Dinner(_today.AddDays(-7), MainIngredient.OilyFish),
        Vegan(_today.AddDays(-4)),
        Dinner(_today.AddDays(-1), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_treat_a_vegan_dinner_as_the_meat_free_one_it_is() => Assert.Empty(_observations);
}
#endif
