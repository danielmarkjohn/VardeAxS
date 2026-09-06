#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Claim;
using Varde.Rewards.PayOut;
using Varde.Rewards.Promises;
using Varde.Rewards.Settlements;

namespace Varde.Rewards.Ledger.for_MemberLedger.when_reconciling;

// pi-lens-ignore: lsp:CS0246
public class and_there_have_been_completions_claims_and_settlements : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    readonly DateOnly _earnedOn = new(2026, 3, 14);
    readonly DateOnly _claimedOn = new(2026, 3, 15);
    readonly DateOnly _settledOn = new(2026, 3, 16);

    IEnumerable<LedgerEntry> _entries = [];
    MemberStanding _standing = null!;

    async Task Establish()
    {
        object[] history =
        [
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            new ChoreCompleted(CompletionId.New(), ChoreId.New(), "Vaske bilen", ChoreKind.Oppdrag, _earnedOn, new ExperiencePoints(35), new RewardAmount(100), Level.Start),
            new RewardClaimed(ClaimId.New(), RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(30), _claimedOn),
            new RewardSettled(SettlementId.New(), new RewardAmount(20), SettlementKind.Cash, _mum, _settledOn),
        ];

        var completions = await Project<MemberCompletionLog>(history);
        var claims = await Project<MemberClaimLog>(history);
        var settlements = await Project<MemberSettlementLog>(history);
        _standing = (await Project<MemberStanding>(history))!;
        _entries = LedgerComposer.For(_emily, completions, claims, settlements).Entries;
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_show_the_newest_movement_first() => Assert.Equal([LedgerEntryKind.Settled, LedgerEntryKind.Claimed, LedgerEntryKind.Earned], _entries.Select(entry => entry.Kind));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_fold_the_running_balance_before_reversing_the_rows() => Assert.Equal([50, 70, 100], _entries.Select(entry => entry.RunningBalance.Value));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_reconcile_with_the_balance_the_household_pays_from() => Assert.Equal(_standing.Owed(), _entries.First().RunningBalance);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_each_household_date() => Assert.Equal([_settledOn, _claimedOn, _earnedOn], _entries.Select(entry => entry.On));

    async Task<T?> Project<T>(object[] history)
        where T : class
    {
        // pi-lens-ignore: lsp:CS0246
        var scenario = new ReadModelScenario<T>();
        await scenario.Given.ForEventSource(_emily).Events(history);
        return scenario.Instance;
    }
}
#endif
