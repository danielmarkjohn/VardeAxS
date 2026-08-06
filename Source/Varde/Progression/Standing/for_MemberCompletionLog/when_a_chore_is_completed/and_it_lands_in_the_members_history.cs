#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_a_chore_is_completed;

// The projection-level pin for the defect that made the split necessary: this history used to hang
// off MemberStanding next to a root-level [AddFrom] fed by the same ChoreCompleted event, and the
// children clause then contributed nothing at all. The history came back empty while the totals
// beside it were correct, which is exactly how it stayed unnoticed. See MemberCompletionLog.
public class and_it_lands_in_the_members_history : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly CompletionId _completion = CompletionId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    ReadModelScenario<MemberCompletionLog> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_emily)
            .Events(
                new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
                new ChoreCompleted(
                    _completion,
                    _washTheCar,
                    "Vaske bilen",
                    ChoreKind.Oppdrag,
                    _saturday,
                    new ExperiencePoints(35),
                    new RewardAmount(15),
                    Level.Start));

    [Fact] void should_stand_on_the_members_own_id() => Assert.Equal(_emily, _scenario.Instance!.Id);

    [Fact] void should_record_the_chore_in_the_members_history() =>
        Assert.Equal(
            new CompletionEntry(
                _completion,
                _washTheCar,
                "Vaske bilen",
                _saturday,
                new ExperiencePoints(35),
                new RewardAmount(15),
                Level.Start),
            _scenario.Instance!.Completions.Single());

    [Fact] void should_say_the_chore_is_done_for_that_day() =>
        Assert.True(_scenario.Instance!.HasCompleted(_washTheCar, _saturday));
}
#endif
