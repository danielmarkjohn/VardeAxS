#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// Both sides are driven from events rather than handed over as read models: the balance Emily is
// spending is projected from what she actually did, and the treat's price is projected from what the
// household actually offered. A spec that seeds either by hand cannot tell a working projection from
// one that produces nothing, and this is the rule that decides whether money leaves the ledger.
public class and_she_has_saved_enough_for_it : given.a_child_spending_what_she_has_earned
{
    readonly RewardId _filmkveld = RewardId.New();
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

        Scenario.Given.ForEventSource(_filmkveld).Events(
            new RewardOffered("Filmkveld", RewardKind.Experience, new RewardAmount(30), Level.Start, MemberId.NotSet));
    }

    async Task Because() => Result = await Scenario.Execute(new ClaimReward(Emily, _filmkveld));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_succeed() => Result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_record_the_treat_as_it_stood_the_day_she_chose_it() =>
        await Scenario.EventSequence.ShouldHaveAppendedEvent<RewardClaimed>(
            Emily,
            @event =>
                @event.ClaimId.Value != Guid.Empty &&
                @event.RewardId == _filmkveld &&
                @event.Title.Value == "Filmkveld" &&
                @event.Kind == RewardKind.Experience &&
                @event.Price.Value == 30 &&
                @event.ClaimedOn == Today);

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_append_nothing_besides_the_claim() =>
        await Scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
