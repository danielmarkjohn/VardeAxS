#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_counting_a_streak;

public class and_a_day_in_the_middle_was_missed : Specification
{
    readonly DateOnly _saturday = new(2026, 3, 14);
    MemberCompletionLog _emily = null!;
    int _streak;

    void Establish() =>
        _emily = new MemberCompletionLog(
            MemberId.New(),
            [
                Done(new DateOnly(2026, 3, 11)),
                Done(new DateOnly(2026, 3, 13)),
                Done(_saturday)
            ]);

    void Because() => _streak = _emily.StreakOn(_saturday);

    [Fact] void should_stop_counting_at_the_missed_day() => Assert.Equal(2, _streak);

    static CompletionEntry Done(DateOnly on) =>
        new(CompletionId.New(), ChoreId.New(), "Re sengen", on, new ExperiencePoints(20), RewardAmount.Nothing, Level.Start);
}
#endif
