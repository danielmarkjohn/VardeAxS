#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.Promises;
using Varde.Rewards.Settlements;

namespace Varde.Rewards.Ledger.for_MemberLedger.when_reconciling;

// pi-lens-ignore: lsp:CS0246
public class and_three_movements_land_on_the_same_day : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly DateOnly _saturday = new(2026, 3, 14);
    MemberLedger _ledger = null!;

    void Because()
    {
        var completion = new MemberCompletionLog(
            _emily,
            [new CompletionEntry(CompletionId.New(), ChoreId.New(), "Vaske bilen", _saturday, new ExperiencePoints(35), new RewardAmount(100), Level.Start)]);
        var claim = new MemberClaimLog(
            _emily,
            [new ClaimEntry(ClaimId.New(), RewardId.New(), "Filmkveld", RewardKind.Experience, new RewardAmount(30), _saturday, DateOnly.MinValue)]);
        var settlement = new MemberSettlementLog(
            _emily,
            [new SettlementEntry(SettlementId.New(), new RewardAmount(20), SettlementKind.Cash, MemberId.New(), _saturday)]);

        _ledger = LedgerComposer.For(_emily, completion, claim, settlement);
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_order_earned_then_claimed_then_settled_before_reversing_for_display() => Assert.Equal([LedgerEntryKind.Settled, LedgerEntryKind.Claimed, LedgerEntryKind.Earned], _ledger.Entries.Select(entry => entry.Kind));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_finish_on_the_same_balance_regardless_of_equal_dates() => Assert.Equal(50, _ledger.Entries.First().RunningBalance.Value);
}
#endif
