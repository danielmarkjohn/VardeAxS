#if DEBUG
namespace Varde.Kitchen.for_Balance.when_noticing_a_run_of_meat;

// Four meat dinners and three of something else is a perfectly ordinary week. An app that comments
// on it is wallpaper inside a fortnight.
public class and_only_four_of_the_last_seven_dinners_were_meat : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-14), MainIngredient.Chicken),
        Dinner(_today.AddDays(-13), MainIngredient.OilyFish),
        Dinner(_today.AddDays(-12), MainIngredient.WhiteFish),
        MeatFree(_today.AddDays(-11)),
        Dinner(_today.AddDays(-10), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-6), MainIngredient.Beef),
        Dinner(_today.AddDays(-5), MainIngredient.Pork),
        Dinner(_today.AddDays(-4), MainIngredient.Chicken),
        Dinner(_today.AddDays(-3), MainIngredient.Lamb),
        Dinner(_today.AddDays(-2), MainIngredient.WhiteFish),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_leave_an_ordinary_week_alone() => Assert.Empty(_observations);
}
#endif
