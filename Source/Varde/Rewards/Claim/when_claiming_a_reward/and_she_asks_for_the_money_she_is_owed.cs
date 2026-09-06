#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// A cash-out is a request, not a settlement. It is recorded at a price of nothing so it consumes no
// balance — the kroner leave the ledger only when a parent records having handed them over. If the
// claim paid itself the same money would go twice: once here and once in the kitchen.
public class and_she_asks_for_the_money_she_is_owed : given.a_child_spending_what_she_has_earned
{
    readonly RewardId _penger = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    async Task Establish()
    {
        await Scenario.WithStandingFromEvents(Emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            new ChoreCompleted(
                CompletionId.New(),
                _washTheCar,
                "Vaske bilen",
                ChoreKind.Oppdrag,
                _saturday,
                new ExperiencePoints(35),
                new RewardAmount(50),
                Level.Start));

        Scenario.Given.ForEventSource(_penger).Events(
            new RewardOffered("Penger", RewardKind.Cash, RewardAmount.Nothing, Level.Start, MemberId.NotSet));
    }

    async Task Because() => Result = await Scenario.Execute(new ClaimReward(Emily, _penger));

    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_request_without_it_costing_her_anything() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RewardClaimed>(
            Emily,
            @event =>
                @event.RewardId == _penger &&
                @event.Title.Value == "Penger" &&
                @event.Kind == RewardKind.Cash &&
                @event.Price.Value == 0);

    [Fact] async Task should_append_nothing_besides_the_claim() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
