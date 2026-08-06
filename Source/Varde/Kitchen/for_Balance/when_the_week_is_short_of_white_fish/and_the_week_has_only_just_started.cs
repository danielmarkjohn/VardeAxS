#if DEBUG
namespace Varde.Kitchen.for_Balance.when_the_week_is_short_of_white_fish;

// Tuesday. "No white fish yet this week" is trivially true of every household alive on a Monday and
// a Tuesday, and saying it then is nagging about a week that has barely begun.
public class and_the_week_has_only_just_started : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
    EatenDinner[] _dinners = null!;
    IEnumerable<BalanceObservation> _observations = null!;

    void Establish() => _dinners =
    [
        Dinner(_today.AddDays(-15), MainIngredient.WhiteFish),
        Dinner(_today.AddDays(-14), MainIngredient.OilyFish),
        MeatFree(_today.AddDays(-13)),
        Dinner(_today.AddDays(-12), MainIngredient.Chicken),
        Dinner(_today.AddDays(-11), MainIngredient.Beef),
        Dinner(_today.AddDays(-10), MainIngredient.WhiteFish),
        MeatFree(_today.AddDays(-8)),
        Dinner(_today.AddDays(-5), MainIngredient.Pork),
        Dinner(_today.AddDays(-1), MainIngredient.Chicken),
        Dinner(_today, MainIngredient.Beef),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_wait_until_the_week_is_under_way() => Assert.Empty(_observations);
}
#endif
