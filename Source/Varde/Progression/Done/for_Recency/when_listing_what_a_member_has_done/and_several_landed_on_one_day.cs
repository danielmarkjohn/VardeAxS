#if DEBUG
namespace Varde.Progression.Done.for_Recency.when_listing_what_a_member_has_done;

/// <summary>
/// Three chores on one afternoon come back latest first, not in the order the day started.
/// </summary>
/// <remarks>
/// A completion is dated to a day and no finer, so the sort key cannot separate three chores done on
/// one Saturday. What separates them is the order they were appended in, and that survives only
/// because the sort is stable and the collection is reversed before it. Drop the reverse and this
/// list opens with the first thing she did that morning while calling itself most recent first —
/// which reads correctly and is wrong, so it needs a spec rather than a comment.
/// </remarks>
public class and_several_landed_on_one_day : given.a_member_with_a_long_history
{
    IEnumerable<DoneEntry> _recent;

    void Because() =>
        _recent = Recency.MostRecent(
            History(
                Done(daysAgo: 3),
                Done(daysAgo: 0, experience: 5),
                Done(daysAgo: 0, experience: 18),
                Done(daysAgo: 0, experience: 30)));

    [Fact] void should_open_with_the_last_of_today_rather_than_the_first() =>
        Assert.Equal(30, _recent.First().ExperienceAwarded.Value);

    [Fact] void should_walk_back_through_the_day_before_leaving_it() =>
        Assert.Equal([30, 18, 5], _recent.Take(3).Select(entry => entry.ExperienceAwarded.Value));

    [Fact] void should_reach_the_older_day_last() =>
        Assert.Equal("3 dager siden", _recent.Last().Title.Value);
}
#endif
