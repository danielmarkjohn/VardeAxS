#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_saying_how_long_it_has_been;

// The whole row, once. The tags travel across because they are what the card draws — and Effort in
// particular is carried rather than filtered on: AheadOfTime means a dish had to be started
// yesterday, so excluding it looks obviously right and would drop fårikål, which is the dish the
// whole Attention axis was split out to describe.
public class and_it_was_last_on_the_table_nine_weeks_ago : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook _farikal = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _farikal =
        MakesItself("Fårikål", Effort.AheadOfTime, _today.AddDays(-63)) with
        {
            MainIngredients = MainIngredient.Lamb,
        };

    void Because() => _shortlist = Unattended.Shortlist([_farikal], _today);

    [Fact] void should_say_how_many_whole_weeks_it_has_been() =>
        Assert.Equal(9, Assert.Single(_shortlist).WeeksSinceLastMade);

    [Fact] void should_carry_the_dish_across_with_everything_a_card_draws() =>
        Assert.Equal(
            new DinnerOption(
                _farikal.Dish,
                "Fårikål",
                MainIngredient.Lamb,
                DietStyle.NotStated,
                Effort.AheadOfTime,
                LastHad.NotForAWhile,
                9),
            Assert.Single(_shortlist));
}
#endif
