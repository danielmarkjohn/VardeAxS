#if DEBUG
namespace Varde.Kitchen.for_Balance.when_a_subject_has_been_off_the_table_for_weeks;

// A day short of three weeks.
public class and_a_meat_free_dinner_was_two_weeks_ago : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        MeatFree(_today.AddDays(-20)),
        Dinner(_today.AddDays(-19), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-17), MainIngredient.Chicken),
        Dinner(_today.AddDays(-15), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-13), MainIngredient.Beef),
        Dinner(_today.AddDays(-11), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-9), MainIngredient.Pork),
        Dinner(_today.AddDays(-7), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-4), MainIngredient.Chicken),
        Dinner(_today.AddDays(-1), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_leave_the_household_to_it() => Assert.Empty(_observations);
}
#endif
