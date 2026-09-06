#if DEBUG
namespace Varde.Rewards.Ledger.for_MemberLedgerForMemberValidator.when_somebody_asks_for_a_ledger;

// pi-lens-ignore: lsp:CS0246
public class and_a_sibling_asks_for_it : Specification
{
    readonly MemberId _emily = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;

    void Because() =>
        _result = new MemberLedgerForMemberValidator(
            new FakeMemberSession(MemberId.New(), MemberRole.Child))
            .Validate(new MemberLedgerForMemberParameters(_emily));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_sibling() => Assert.False(_result.IsValid);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_say_the_history_belongs_to_somebody_else() => Assert.Contains(
        _result.Errors,

        // pi-lens-ignore: lsp:CS0103
        error => error.ErrorMessage == RewardsMessages.Ledger_MustBeOwnLedger);
}
#endif
