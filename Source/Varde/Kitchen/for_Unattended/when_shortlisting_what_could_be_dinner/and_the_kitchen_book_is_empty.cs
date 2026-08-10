#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_shortlisting_what_could_be_dinner;

public class and_the_kitchen_book_is_empty : Specification
{
    readonly DateOnly _today = new(2026, 3, 10);
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Because() => _shortlist = Unattended.Shortlist([], _today);

    [Fact] void should_offer_nothing_rather_than_falling_over() => Assert.Empty(_shortlist);
}
#endif
