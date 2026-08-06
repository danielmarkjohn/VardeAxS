#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_counting_a_streak;

public class and_every_day_back_from_it_has_something_done : Specification
{
    readonly DateOnly _saturday = new(2026, 3, 14);
    MemberCompletionLog _emily = null!;
    int _streak;

    void Establish() =>
        _emily = new MemberCompletionLog(
            MemberId.New(),
            [
                Done(new DateOnly(2026, 3, 12)),
                Done(new DateOnly(2026, 3, 13)),
                Done(_saturday)
            ]);

    void Because() => _streak = _emily.StreakOn(_saturday);

    [Fact] void should_count_every_day_in_the_run() => Assert.Equal(3, _streak);

    static CompletionEntry Done(DateOnly on) =>
        new(CompletionId.New(), ChoreId.New(), "Re sengen", on, new ExperiencePoints(20), RewardAmount.Nothing, Level.Start);
}
#endif
