#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_ordering_the_shortlist;

// The ordering rule, stated in one spec: longest off the table first, and anything from the last
// seven days sinks to the bottom without being dropped. Sunk rather than dropped because a soup made
// on Sunday is a perfectly ordinary Tuesday answer — hiding it would be the list deciding for the
// household instead of telling it what is in the book.
public class and_one_of_them_was_on_the_table_this_week : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook[] _book = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _book =
    [
        MakesItself("Lapskaus", _today.AddDays(-3)),
        MakesItself("Fårikål", _today.AddDays(-63)),
        MakesItself("Ertesuppe", _today.AddDays(-21)),
    ];

    void Because() => _shortlist = Unattended.Shortlist(_book, _today);

    [Fact] void should_offer_the_one_that_has_been_off_the_table_longest_first() =>
        Assert.Equal(
            ["Fårikål", "Ertesuppe", "Lapskaus"],
            _shortlist.Select(option => option.Name.Value));

    [Fact] void should_still_offer_the_one_from_this_week() =>
        Assert.Equal(LastHad.PlentyOfLately, _shortlist[2].LastHad);

    [Fact] void should_say_of_the_other_two_that_it_has_been_a_while() =>
        Assert.Equal(
            [LastHad.NotForAWhile, LastHad.NotForAWhile],
            _shortlist.Take(2).Select(option => option.LastHad));
}
#endif
