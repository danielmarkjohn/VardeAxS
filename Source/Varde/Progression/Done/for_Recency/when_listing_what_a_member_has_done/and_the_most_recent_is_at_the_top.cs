#if DEBUG
namespace Varde.Progression.Done.for_Recency.when_listing_what_a_member_has_done;

/// <summary>
/// Newest first, and the ordering is stated here rather than inherited from the projection.
/// </summary>
/// <remarks>
/// The history arrives oldest first, because that is the order the children clause appends in. If the
/// composition ever stops reversing it, the screen quietly becomes a list of the oldest things she
/// ever did — which still looks like a working list, and is the reason this is asserted on the whole
/// sequence rather than on the first row.
/// </remarks>
public class and_the_most_recent_is_at_the_top : given.a_member_with_a_long_history
{
    IEnumerable<DoneEntry> _recent;

    void Because() => _recent = Recency.MostRecent(TwentyDaysOfWork());

    [Fact] void should_open_with_what_she_did_today() =>
        Assert.Equal("0 dager siden", _recent.First().Title.Value);

    [Fact] void should_run_backwards_through_the_days_without_skipping_one() =>
        Assert.Equal(
            [.. Enumerable.Range(0, 12).Select(daysAgo => $"{daysAgo} dager siden")],
            _recent.Select(entry => entry.Title.Value));
}
#endif
