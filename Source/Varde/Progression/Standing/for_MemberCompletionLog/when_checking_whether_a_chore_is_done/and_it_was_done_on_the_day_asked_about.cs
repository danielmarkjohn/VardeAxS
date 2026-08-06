#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_checking_whether_a_chore_is_done;

public class and_it_was_done_on_the_day_asked_about : Specification
{
    readonly ChoreId _washTheCar = ChoreId.New();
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
                    _saturday,
                    new ExperiencePoints(35),
                    new RewardAmount(15),
                    Level.Start)
            ]);

    void Because() => _isDone = _emily.HasCompleted(_washTheCar, _saturday);

    [Fact] void should_say_the_chore_is_already_done() => Assert.True(_isDone);
}
#endif
