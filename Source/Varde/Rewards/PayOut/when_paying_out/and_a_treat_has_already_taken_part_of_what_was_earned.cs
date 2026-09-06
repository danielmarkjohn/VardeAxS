#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.Claim;

using SettleReward = Varde.Rewards.PayOut.PayOut;

namespace Varde.Rewards.PayOut.when_paying_out;

// The three specs beside this one hand the balance over as a read model, so they cannot tell a
// working projection from one that produces nothing. This one refuses to: Emily earned 100 kr across
// two Saturdays and spent 60 of it on a filmkveld, so 40 kr is left and a parent reaching for 50 is
// reaching for money a treat has already taken.
//
// One balance, not two. If a claim did not come off the same pot the coins come off, a parent would
// be allowed to hand over the full hundred and Emily would have been paid for the filmkveld as well
// as given it.
public class and_a_treat_has_already_taken_part_of_what_was_earned : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly RewardId _filmkveld = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    readonly CommandScenario<SettleReward> _scenario = new();
    CommandResult _result;

    async Task Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent);

        await _scenario.WithStandingFromEvents(_emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Completion(_saturday),
            Completion(_saturday.AddDays(7)),
            new RewardClaimed(ClaimId.New(), _filmkveld, "Filmkveld", RewardKind.Experience, new RewardAmount(60), new DateOnly(2026, 3, 14)));
    }

    async Task Because() => _result = await _scenario.Validate(new SettleReward(_emily, new RewardAmount(50), SettlementKind.Cash));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_that_is_more_than_is_owed() =>
        _result.ShouldHaveValidationErrorFor(RewardsMessages.PayOut_AmountIsMoreThanOwed);

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_something_going_wrong() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    ChoreCompleted Completion(DateOnly on) =>
        new(CompletionId.New(),
            _washTheCar,
            "Vaske bilen",
            ChoreKind.Oppdrag,
            on,
            new ExperiencePoints(20),
            new RewardAmount(50),
            Level.Start);
}
#endif
