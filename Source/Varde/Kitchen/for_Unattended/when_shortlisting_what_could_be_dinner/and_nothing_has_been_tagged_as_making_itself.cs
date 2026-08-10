#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_shortlisting_what_could_be_dinner;

// The state every household is in on the day it starts, and for a good while after: the kitchen book
// has dinners in it and nobody has got round to describing them. The registry is filled in as the
// household learns — a dish is typically made several times before anyone tags it — so an empty
// shortlist here is the ordinary case rather than a fault, and it is why the read model carries a
// count of dinners beside the list.
public class and_nothing_has_been_tagged_as_making_itself : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook[] _book = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _book =
    [
        NobodyHasSaid("Fiskegrateng", _today.AddDays(-40)),
        NobodyHasSaid("Kjøttkaker", _today.AddDays(-9)),
        NeedsWatching("Pannekaker", _today.AddDays(-21)),
        NeedsWatching("Omelett", NeverMade),
    ];

    void Because() => _shortlist = Unattended.Shortlist(_book, _today);

    [Fact] void should_offer_nothing() => Assert.Empty(_shortlist);
}
#endif
