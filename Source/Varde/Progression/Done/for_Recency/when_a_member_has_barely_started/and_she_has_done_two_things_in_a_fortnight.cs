#if DEBUG
using Varde.Progression.Done.for_Recency.when_listing_what_a_member_has_done.given;

namespace Varde.Progression.Done.for_Recency.when_a_member_has_barely_started;

/// <summary>
/// A quiet fortnight comes back as two rows, and nothing is put in the other ten places.
/// </summary>
/// <remarks>
/// The case the whole design exists for. A seven-cell grid would render this member's fortnight as
/// four filled boxes and ten empty ones; a fixed twelve-row list padded to its cap would do the same
/// thing with different pixels. Neither happens here: the list is the length of what she has done,
/// there is no slot standing empty, and nothing anywhere reports that it is shorter than somebody
/// else's.
/// <para>
/// Note also what is <i>not</i> asserted: that the list is short. Two rows is not a fact about her
/// week — it is a fact about how much history exists, and the cap is a ceiling rather than a target.
/// </para>
/// </remarks>
public class and_she_has_done_two_things_in_a_fortnight : a_member_with_a_long_history
{
    IEnumerable<DoneEntry> _recent;

    void Because() => _recent = Recency.MostRecent(History(Done(daysAgo: 13), Done(daysAgo: 6)));

    [Fact] void should_list_the_two_things_she_did() => Assert.Equal(2, _recent.Count());

    [Fact] void should_not_pad_the_list_out_to_its_cap() =>
        Assert.DoesNotContain(_recent, entry => entry.Title.Value.Length == 0);

    [Fact] void should_still_put_the_more_recent_one_first() =>
        Assert.Equal("6 dager siden", _recent.First().Title.Value);
}
#endif
