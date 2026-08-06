#if DEBUG
namespace Varde.Kitchen.for_Balance.when_observing_what_the_household_has_been_eating;

// Fourteen dinners on record, nine of them described. The five nobody wrote anything about must not
// unlock an engine that has been told nothing.
public class and_undescribed_dinners_are_padding_out_a_short_history : given.a_household_that_has_been_eating
{
    readonly DateOnly _today = new(2026, 3, 10);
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
        Undescribed(_today.AddDays(-8)),
        Undescribed(_today.AddDays(-5)),
        Undescribed(_today.AddDays(-4)),
        Undescribed(_today.AddDays(-2)),
        Undescribed(_today.AddDays(-1)),
    ];

    void Because() => _observations = Balance.Observe(_dinners, _today);

    [Fact] void should_count_only_the_dinners_the_household_actually_described() =>
        Assert.Empty(_observations);
}
#endif
