#if DEBUG
namespace Varde.Kitchen.for_Balance.when_a_subject_has_been_off_the_table_for_weeks;

// The meat-free gap is deliberately shorter than the fish one: it is the habit that decays quietly.
public class and_it_is_three_weeks_since_a_meat_free_dinner : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly BalanceObservation _expected =
        new(ObservationKind.NotForAWhile, ObservationTone.Suggestion, BalanceSubject.Vegetarian, 0, 3);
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
        Dinner(_today.AddDays(-4), MainIngredient.Chicken),
        Dinner(_today.AddDays(-1), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_gently_suggest_a_meat_free_dinner() =>
        Assert.Equal(_expected, Assert.Single(_observations));
}
#endif
