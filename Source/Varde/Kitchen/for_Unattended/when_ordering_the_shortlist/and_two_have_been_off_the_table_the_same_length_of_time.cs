#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_ordering_the_shortlist;

// A tie has to break on something, and it has to break on the same thing twice: the shortlist is
// read, put down, and read again ten minutes later, and two dishes swapping places between the two
// readings is the sort of thing that makes a screen feel untrustworthy without anybody being able to
// say why.
public class and_two_have_been_off_the_table_the_same_length_of_time : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook[] _book = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _book =
    [
        MakesItself("lapskaus", _today.AddDays(-30)),
        MakesItself("Betasuppe", _today.AddDays(-30)),
        MakesItself("Ertesuppe", _today.AddDays(-30)),
    ];

    void Because() => _shortlist = Unattended.Shortlist(_book, _today);

    [Fact] void should_fall_back_on_the_name_without_minding_the_capital() =>
        Assert.Equal(
            ["Betasuppe", "Ertesuppe", "lapskaus"],
            _shortlist.Select(option => option.Name.Value));
}
#endif
