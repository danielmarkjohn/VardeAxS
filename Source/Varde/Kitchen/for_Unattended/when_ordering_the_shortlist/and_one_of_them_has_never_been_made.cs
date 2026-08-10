#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_ordering_the_shortlist;

// ⚠ The sentinel trap, from the side that matters. A dish written down and never cooked has no gap
// at all, and the obvious encoding of that — DateOnly.MinValue, as RememberedDish is obliged to use
// on the wire — makes it the longest gap in the book. It would sit at the top of the shortlist, so
// the first thing a tired parent were offered would be the one dish in the house nobody has ever
// cooked. DishInTheBook.LastMadeOn is nullable so that cannot happen, and LastHad.Never is where it
// lands instead: on the list, because a household that has just filled in its book and cooked
// nothing from it must not be told there is nothing it can eat — and last, because at half past five
// the dish somebody has made before is the better answer.
public class and_one_of_them_has_never_been_made : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook[] _book = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _book =
    [
        MakesItself("Kålrabistappe", NeverMade),
        MakesItself("Lapskaus", _today.AddDays(-2)),
        MakesItself("Fårikål", _today.AddDays(-63)),
    ];

    void Because() => _shortlist = Unattended.Shortlist(_book, _today);

    [Fact] void should_offer_the_one_nobody_has_cooked_last_rather_than_first() =>
        Assert.Equal(
            ["Fårikål", "Lapskaus", "Kålrabistappe"],
            _shortlist.Select(option => option.Name.Value));

    [Fact] void should_say_it_has_never_been_on_the_table() =>
        Assert.Equal(LastHad.Never, _shortlist[2].LastHad);

    [Fact] void should_not_invent_a_gap_for_it() => Assert.Equal(0, _shortlist[2].WeeksSinceLastMade);
}
#endif
