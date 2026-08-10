#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_shortlisting_what_could_be_dinner;

// Five, and it is a promise the screen makes rather than a technical limit: this list is read by
// somebody standing in a kitchen at half past five, and ten is a menu. The five that survive the cut
// are the five longest off the table, because that is what the ordering means — a cap applied to a
// differently-ordered list would quietly change the answer rather than shorten it.
public class and_there_are_more_of_them_than_the_screen_offers : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook[] _book = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _book =
    [
        MakesItself("Ertesuppe", _today.AddDays(-70)),
        MakesItself("Lapskaus", _today.AddDays(-63)),
        MakesItself("Fårikål", _today.AddDays(-56)),
        MakesItself("Betasuppe", _today.AddDays(-49)),
        MakesItself("Gulasj", _today.AddDays(-42)),
        MakesItself("Kålsuppe", _today.AddDays(-35)),
        MakesItself("Tomatsuppe", _today.AddDays(-28)),
    ];

    void Because() => _shortlist = Unattended.Shortlist(_book, _today);

    [Fact] void should_offer_no_more_than_the_screen_holds() =>
        Assert.Equal(Unattended.HowManyToOffer, _shortlist.Count);

    [Fact] void should_keep_the_five_that_have_been_off_the_table_longest() =>
        Assert.Equal(
            ["Ertesuppe", "Lapskaus", "Fårikål", "Betasuppe", "Gulasj"],
            _shortlist.Select(option => option.Name.Value));
}
#endif
