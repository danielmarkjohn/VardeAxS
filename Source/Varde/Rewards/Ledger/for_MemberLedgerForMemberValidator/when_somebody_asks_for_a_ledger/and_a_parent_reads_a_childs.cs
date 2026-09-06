#if DEBUG
namespace Varde.Rewards.Ledger.for_MemberLedgerForMemberValidator.when_somebody_asks_for_a_ledger;

// pi-lens-ignore: lsp:CS0246
public class and_a_parent_reads_a_childs : Specification
{
    readonly MemberId _emily = MemberId.New();
    FluentValidation.Results.ValidationResult _parent = null!;
    FluentValidation.Results.ValidationResult _own = null!;

    void Because()
    {
        _parent = new MemberLedgerForMemberValidator(
            new FakeMemberSession(MemberId.New(), MemberRole.Parent))
            .Validate(new MemberLedgerForMemberParameters(_emily));
        _own = new MemberLedgerForMemberValidator(
            new FakeMemberSession(_emily, MemberRole.Child))
            .Validate(new MemberLedgerForMemberParameters(_emily));
    }

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_let_a_parent_help() => Assert.True(_parent.IsValid);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_let_a_member_read_their_own_history() => Assert.True(_own.IsValid);
}
#endif
