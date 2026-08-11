#if DEBUG
namespace Varde.Progression.Done.for_Recency.when_listing_what_a_member_has_done;

/// <summary>
/// Twenty days of work come back as twelve rows, and the oldest eight simply do not travel.
/// </summary>
/// <remarks>
/// The cap is a bound on the <i>frame</i>, not a summary of the history: nothing about the eight that
/// stayed behind is reported, counted or hinted at. A "and 8 more" line would be a total, and a total
/// of completions is the one number on this screen that would be monotonic and still wrong, because
/// it invites division by the days she has been a member.
/// </remarks>
public class and_the_list_stops_at_the_cap : given.a_member_with_a_long_history
{
    IEnumerable<DoneEntry> _recent;

    void Because() => _recent = Recency.MostRecent(TwentyDaysOfWork());

    [Fact] void should_hand_over_exactly_what_the_cap_allows() =>
        Assert.Equal(MemberDone.HowManyToShow, _recent.Count());

    [Fact] void should_drop_the_oldest_rather_than_the_newest() =>
        Assert.DoesNotContain("12 dager siden", _recent.Select(entry => entry.Title.Value));
}
#endif
