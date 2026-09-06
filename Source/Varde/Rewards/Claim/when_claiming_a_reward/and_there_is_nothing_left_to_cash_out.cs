#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;
using Varde.Rewards.PayOut;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// Cashing out is the one claim the catalogue does not price, so affordability says nothing about it
// — nothing costs nothing. What makes it valid is that there is something waiting to be handed over,
// and Emily's 50 kr was handed over last Sunday.
public class and_there_is_nothing_left_to_cash_out : given.a_child_spending_what_she_has_earned
{
    readonly RewardId _penger = RewardId.New();
    readonly MemberId _mum = MemberId.New();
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
                Level.Start),
            new RewardSettled(SettlementId.New(), new RewardAmount(50), SettlementKind.Cash, _mum, new DateOnly(2026, 3, 14)));

        Scenario.Given.ForEventSource(_penger).Events(
            new RewardOffered("Penger", RewardKind.Cash, RewardAmount.Nothing, Level.Start, MemberId.NotSet));
    }

    async Task Because() => Result = await Scenario.Validate(new ClaimReward(Emily, _penger));

    [Fact] void should_not_succeed() => Result.ShouldNotBeSuccessful();

    [Fact] void should_say_there_is_nothing_to_cash_out() =>
        Result.ShouldHaveValidationErrorFor(RewardsMessages.Claim_NothingToCashOut);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        Result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);
}
#endif
