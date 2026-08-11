#if DEBUG
namespace Varde.Progression.Done.for_Recency.when_listing_what_a_member_has_done;

/// <summary>
/// Two identical chores done a week apart are indistinguishable once they leave the server.
/// </summary>
/// <remarks>
/// ⚠️ <b>This is the guard on the whole design, and it works by equality rather than by absence.</b>
/// There is no way to assert that a record has no date, but two entries differing <i>only</i> in the
/// day they were done must compare equal — and the moment somebody adds a day, a weekday, a
/// "days ago" or a relative label to <see cref="DoneEntry"/>, they stop comparing equal and this goes
/// red.
/// <para>
/// What it protects is not tidiness. With a day on every row, twelve rows are the set of distinct
/// days a member was active, which is <c>MemberCompletionLog.StreakOn</c> with the arithmetic moved
/// into the browser — handed to a member who may have switched the streak off, on the screen where
/// she switched it off. Everything else the week strip was refused for follows from the same field:
/// a completion rate, a heat map, a per-day count, a personal best.
/// </para>
/// </remarks>
public class and_no_day_travels_with_them : given.a_member_with_a_long_history
{
    IEnumerable<DoneEntry> _recent;

    void Because() =>
        _recent = Recency.MostRecent(
            History(Done(daysAgo: 7, experience: 18, reward: 10), Done(daysAgo: 0, experience: 18, reward: 10)));

    // Titled by age in the given, so they have to be retitled to be genuinely identical but for the
    // day — which is exactly the pair a reader must not be able to tell apart.
    [Fact] void should_leave_nothing_on_the_row_that_says_when_it_happened() =>
        Assert.Equal(
            _recent.First() with { CompletionId = _recent.Last().CompletionId, Title = "same chore" },
            _recent.Last() with { Title = "same chore" });

    [Fact] void should_still_carry_what_the_work_was_worth() =>
        Assert.Equal(18, _recent.First().ExperienceAwarded.Value);

    [Fact] void should_still_carry_what_it_paid() =>
        Assert.Equal(10, _recent.First().RewardAwarded.Value);
}
#endif
