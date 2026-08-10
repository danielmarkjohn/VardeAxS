#if DEBUG
namespace Varde.Kitchen.for_Unattended.when_saying_how_long_it_has_been;

// "Lately" is Balance.RecentWindowDays, read from the constant rather than copied as a seven. Today
// and the six days before it are recent; the seventh day back is not. The two halves of the meal
// week screen have to agree about that — a dinner the observations underneath count as part of this
// week's run must be a dinner the shortlist above them calls recent.
public class and_the_seventh_day_back_is_the_edge_of_lately : given.a_kitchen_book_with_dinners_in_it
{
    readonly DateOnly _today = new(2026, 3, 10);
    DishInTheBook[] _book = null!;
    IReadOnlyList<DinnerOption> _shortlist = null!;

    void Establish() => _book =
    [
        MakesItself("Ertesuppe", _today.AddDays(-(Balance.RecentWindowDays - 1))),
        MakesItself("Lapskaus", _today.AddDays(-Balance.RecentWindowDays)),
    ];

    void Because() => _shortlist = Unattended.Shortlist(_book, _today);

    [Fact] void should_put_the_one_from_outside_the_window_first() =>
        Assert.Equal(["Lapskaus", "Ertesuppe"], _shortlist.Select(option => option.Name.Value));

    [Fact] void should_call_the_one_a_week_ago_a_while_ago() =>
        Assert.Equal(LastHad.NotForAWhile, _shortlist[0].LastHad);

    [Fact] void should_still_call_the_one_six_days_ago_recent() =>
        Assert.Equal(LastHad.PlentyOfLately, _shortlist[1].LastHad);

    [Fact] void should_count_a_week_ago_as_one_whole_week() =>
        Assert.Equal(1, _shortlist[0].WeeksSinceLastMade);

    [Fact] void should_count_six_days_ago_as_no_whole_weeks_at_all() =>
        Assert.Equal(0, _shortlist[1].WeeksSinceLastMade);
}
#endif
