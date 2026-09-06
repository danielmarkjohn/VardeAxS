#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards.Catalog.Offer;

using ClaimReward = Varde.Rewards.Claim.Claim;

namespace Varde.Rewards.Claim.when_claiming_a_reward;

// The other half of the ownership rule. A seven-year-old is often not the one holding the tablet
// when the choice is made, so a parent may claim for her — and the claim still lands on her stream
// and comes out of her savings, not theirs.
// pi-lens-ignore: lsp:CS0246
public class and_a_parent_claims_it_on_her_behalf : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly RewardId _filmkveld = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    // pi-lens-ignore: lsp:CS0246
    readonly CommandScenario<ClaimReward> _scenario = new();
    CommandResult _result;

    async Task Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent).WithToday(_saturday);
        _scenario.Services.AddSingleton<IMemberRewardAccount>(new FakeMemberRewardAccount());

        await _scenario.WithStandingFromEvents(_emily,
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

        _scenario.Given.ForEventSource(_filmkveld).Events(
            new RewardOffered("Filmkveld", RewardKind.Experience, new RewardAmount(30), Level.Start, MemberId.NotSet));
    }

    async Task Because() => _result = await _scenario.Execute(new ClaimReward(_emily, _filmkveld));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_spend_the_childs_savings_rather_than_the_parents() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RewardClaimed>(
            _emily,
            @event =>
                @event.ClaimId.Value != Guid.Empty &&
                @event.RewardId == _filmkveld &&
                @event.Title.Value == "Filmkveld" &&
                @event.Kind == RewardKind.Experience &&
                @event.Price.Value == 30 &&
                @event.ClaimedOn == _saturday);

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_append_nothing_besides_the_claim() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
