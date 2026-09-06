#if DEBUG
using Varde.Chores;
using Varde.Chores.Complete;
using Varde.Household.Members.Add;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards.PayOut;
using Varde.Rewards.Settlements;

namespace Varde.Rewards.Ledger.for_MemberLedger.when_reconciling;

// pi-lens-ignore: lsp:CS0246
public class and_an_old_overdraw_precedes_later_earnings : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    MemberLedger _ledger = null!;
    MemberStanding _standing = null!;

    async Task Because()
    {
        var settlement = new RewardSettled(
            SettlementId.New(),
            new RewardAmount(50),
            SettlementKind.Cash,
            _mum,
            new DateOnly(2026, 3, 14));
        var completion = new ChoreCompleted(
            CompletionId.New(),
            ChoreId.New(),
            "Vaske bilen",
            ChoreKind.Oppdrag,
            new DateOnly(2026, 3, 15),
            new ExperiencePoints(35),
            new RewardAmount(100),
            Level.Start);

        // pi-lens-ignore: lsp:CS0246
        var standing = new ReadModelScenario<MemberStanding>();
        await standing.Given.ForEventSource(_emily).Events(
            new MemberJoinedHousehold("Emily", "fox", MemberRole.Child, "hashed:1234"),
            settlement,
            completion);
        _standing = standing.Instance!;

        _ledger = LedgerComposer.For(
            _emily,
            new MemberCompletionLog(
                _emily,
                [new CompletionEntry(
                    completion.CompletionId,
                    completion.ChoreId,
                    completion.Title,
                    completion.CompletedOn,
                    completion.ExperienceAwarded,
                    completion.RewardAwarded,
                    completion.LevelAtCompletion)]),
            null,
            new MemberSettlementLog(
                _emily,
                [new SettlementEntry(
                    settlement.SettlementId,
                    settlement.Amount,
                    settlement.Kind,
                    settlement.SettledBy,
                    settlement.SettledOn)]));
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_keep_the_old_overdraw_at_zero() => Assert.Equal(0, _ledger.Entries.Last().RunningBalance.Value);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_reconcile_after_the_later_earning() => Assert.Equal(_standing.Owed(), _ledger.Entries.First().RunningBalance);
}
#endif
