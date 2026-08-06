#if DEBUG
namespace Varde.Kitchen.for_Balance.when_the_week_is_short_of_white_fish;

// Sunday. Telling a household what it did not manage in a week it can no longer act on is a report
// card, and this app does not issue those.
public class and_the_week_is_already_over : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 15);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-20), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-19), MainIngredient.OilyFish),
        MeatFree(_today.AddDays(-18)),
        Dinner(_today.AddDays(-17), MainIngredient.Chicken),
        Dinner(_today.AddDays(-16), MainIngredient.Beef),
        Dinner(_today.AddDays(-15), MainIngredient.WhiteFish),
        MeatFree(_today.AddDays(-13)),
        Dinner(_today.AddDays(-6), MainIngredient.Pork),
        Dinner(_today.AddDays(-4), MainIngredient.Chicken),
        Dinner(_today.AddDays(-2), MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_let_a_finished_week_go() => Assert.Empty(_observations);
}
#endif
