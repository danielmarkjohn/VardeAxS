#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_checking_whether_a_chore_is_done;

public class and_it_was_only_done_on_another_day : Specification
{
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _friday = new(2026, 3, 13);
    readonly DateOnly _saturday = new(2026, 3, 14);
    MemberCompletionLog _emily = null!;
    bool _isDone;

    void Establish() =>
        _emily = new MemberCompletionLog(
            MemberId.New(),
            [
                new CompletionEntry(
                    CompletionId.New(),
                    _washTheCar,
                    "Vaske bilen",
                    _friday,
                    new ExperiencePoints(35),
                    new RewardAmount(15),
                    Level.Start)
            ]);

    void Because() => _isDone = _emily.HasCompleted(_washTheCar, _saturday);

    [Fact] void should_leave_the_chore_open_again() => Assert.False(_isDone);
}
#endif
