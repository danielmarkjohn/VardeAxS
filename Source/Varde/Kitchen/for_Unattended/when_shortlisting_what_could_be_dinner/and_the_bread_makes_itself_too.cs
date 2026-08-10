#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_shortlisting_what_could_be_dinner;

// A no-knead loaf is the purest thing in the book that makes itself, and it is not dinner. DishKind
// is the only behavioural fork in the registry and this is the second place it forks — the balance
// engine reads dinners for the same reason, because nobody needs telling they have had a lot of
// bread this week.
public class and_the_bread_makes_itself_too : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook[] _book = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _book =
    [
        BreadThatMakesItself("Eltefritt brød", _today.AddDays(-30)),
        MakesItself("Lapskaus", _today.AddDays(-30)),
    ];

    void Because() => _shortlist = Unattended.Shortlist(_book, _today);

    [Fact] void should_offer_the_dinner_and_nothing_else() =>
        Assert.Equal(["Lapskaus"], _shortlist.Select(option => option.Name.Value));
}
#endif
