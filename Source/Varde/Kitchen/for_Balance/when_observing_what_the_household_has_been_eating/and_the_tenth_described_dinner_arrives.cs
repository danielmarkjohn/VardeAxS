#if DEBUG
namespace Varde.Kitchen.for_Balance.when_observing_what_the_household_has_been_eating;

// The same month as the sibling spec with one more dinner on it. Ten is where the engine starts
// talking, and what it says is measured from the earliest dinner it was ever told about.
public class and_the_tenth_described_dinner_arrives : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    readonly BalanceObservation[] _expected =
    [
        new(ObservationKind.NotForAWhile, ObservationTone.Suggestion, BalanceSubject.WhiteFish, 0, 4),
        new(ObservationKind.NotForAWhile, ObservationTone.Suggestion, BalanceSubject.Vegetarian, 0, 4),
    ];
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-30), MainIngredient.Chicken),
        Dinner(_today.AddDays(-27), MainIngredient.Beef),
        Dinner(_today.AddDays(-24), MainIngredient.Pork),
        Dinner(_today.AddDays(-21), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-18), MainIngredient.Chicken),
        Dinner(_today.AddDays(-15), MainIngredient.Beef),
        Dinner(_today.AddDays(-12), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-9), MainIngredient.Pork),
        Dinner(_today.AddDays(-6), MainIngredient.Chicken),
        Dinner(_today.AddDays(-3), MainIngredient.OilyFish),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_notice_the_white_fish_and_the_meat_free_dinners_are_both_missing() =>
        Assert.Equal(_expected, _observations);
}
#endif
