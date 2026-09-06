#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Rewards;
using Varde.Rewards.Claim;

using SettleReward = Varde.Rewards.PayOut.PayOut;

namespace Varde.Rewards.PayOut.when_paying_out;

// The other side of the same history: 100 kr earned, 60 spent on a filmkveld, and the 40 kr left is
// exactly what a parent may hand over. The boundary is the case worth pinning — a rule written one
// comparison out would refuse the last settlement a member is owed, and the child would be told she
// had already been paid.
// pi-lens-ignore: lsp:CS0246
public class and_the_amount_is_exactly_what_a_treat_left_behind : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly RewardId _filmkveld = RewardId.New();
    readonly ChoreId _washTheCar = ChoreId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);

    // pi-lens-ignore: lsp:CS0246
    readonly CommandScenario<SettleReward> _scenario = new();
    CommandResult _result;

    async Task Establish()
    {
        _scenario.AsMember(_mum, MemberRole.Parent).WithToday(_saturday);
        _scenario.Services.AddSingleton<IMemberRewardAccount>(new FakeMemberRewardAccount());

        await _scenario.WithStandingFromEvents(_emily,
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            Completion(_saturday),
            Completion(_saturday.AddDays(7)),
            new RewardClaimed(ClaimId.New(), _filmkveld, "Filmkveld", RewardKind.Experience, new RewardAmount(60), new DateOnly(2026, 3, 14)));
    }

    async Task Because() => _result = await _scenario.Execute(new SettleReward(_emily, new RewardAmount(40), SettlementKind.Cash));

    // pi-lens-ignore: lsp:CS0246, lsp:CS1061
    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_record_that_the_parent_handed_the_rest_over() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<RewardSettled>(
            _emily,
            @event =>
                @event.SettlementId.Value != Guid.Empty &&
                @event.Amount.Value == 40 &&
                @event.SettledBy == _mum &&
                @event.SettledOn == _saturday);

    // pi-lens-ignore: lsp:CS0246
    [Fact] async Task should_append_nothing_besides_the_settlement() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);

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
