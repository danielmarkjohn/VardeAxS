#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;

using SettleReward = Varde.Rewards.PayOut.PayOut;

namespace Varde.Rewards.PayOut.when_paying_out;

// The case the settlement kind exists for. Nobody in the house has coins on the Saturday Emily is
// owed 50 kr, so the money goes into the sparegris instead — and the household can now say so
// instead of choosing between recording something false and leaving the promise open.
//
// Driven from real events rather than a hand-seeded standing: this decides money, and a spec that
// builds the balance by hand cannot tell you the projection behind it agrees.
public class and_the_money_went_into_savings_rather_than_a_hand : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    readonly CommandScenario<SettleReward> _scenario = new();
    CommandResult _result;

    void Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent);

        _scenario.Given.ForEventSource(_emily).Events(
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
    }

    async Task Because() =>
        _result = await _scenario.Execute(new SettleReward(_emily, new RewardAmount(50), SettlementKind.Savings));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_that_the_money_was_put_away_rather_than_handed_over() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RewardSettled>(
            _emily,
            @event =>
                @event.Amount.Value == 50 &&
                @event.Kind == SettlementKind.Savings &&
                @event.SettledBy == _mum);

    [Fact] async Task should_append_nothing_besides_the_settlement() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
