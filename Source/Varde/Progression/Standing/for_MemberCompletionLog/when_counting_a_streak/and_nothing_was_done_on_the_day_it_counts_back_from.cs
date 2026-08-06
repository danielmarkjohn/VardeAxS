#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_counting_a_streak;

public class and_nothing_was_done_on_the_day_it_counts_back_from : Specification
{
    readonly DateOnly _saturday = new(2026, 3, 14);
    MemberCompletionLog _emily = null!;
    int _streak;

    void Establish() =>
        _emily = new MemberCompletionLog(
            MemberId.New(),
            [
                Done(new DateOnly(2026, 3, 12)),
                Done(new DateOnly(2026, 3, 13))
            ]);

    void Because() => _streak = _emily.StreakOn(_saturday);

    [Fact] void should_show_no_streak_until_something_is_done_that_day() => Assert.Equal(0, _streak);

    static CompletionEntry Done(DateOnly on) =>
        new(CompletionId.New(), ChoreId.New(), "Re sengen", on, new ExperiencePoints(20), RewardAmount.Nothing, Level.Start);
}
#endif
