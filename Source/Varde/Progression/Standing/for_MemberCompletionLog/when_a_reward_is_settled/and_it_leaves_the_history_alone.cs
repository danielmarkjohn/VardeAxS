#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Rewards;
using Varde.Rewards.PayOut;

namespace Varde.Progression.Standing.for_MemberCompletionLog.when_a_reward_is_settled;

// Being paid is not the same as not having done it. The queue reconstructs what is still owed by
// walking this history and skipping what settlement already covered, so an entry that disappeared
// once it was paid for would take the breakdown with it.
public class and_it_leaves_the_history_alone : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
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
                    new RewardAmount(50),
                    Level.Start),
                new RewardSettled(SettlementId.New(), new RewardAmount(20), SettlementKind.Cash, _mum, new DateOnly(2026, 3, 14)));

    [Fact] void should_keep_the_chore_in_the_members_history() =>
        Assert.Single(_scenario.Instance!.Completions);

    [Fact] void should_still_say_the_chore_was_done_that_day() =>
        Assert.True(_scenario.Instance!.HasCompleted(_washTheCar, _saturday));
}
#endif
