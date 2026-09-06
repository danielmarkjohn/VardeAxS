#if DEBUG
namespace Varde.Rewards.Ledger.for_MemberLedger.when_reconciling;

// pi-lens-ignore: lsp:CS0246
public class and_nothing_has_happened_yet : Specification
{
    readonly MemberId _emily = MemberId.New();
    MemberLedger _ledger = null!;

    void Because() => _ledger = LedgerComposer.For(_emily, null, null, null);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_return_the_members_empty_ledger() => Assert.Equal(_emily, _ledger.Id);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_invent_no_movements() => Assert.Empty(_ledger.Entries);
}
#endif
