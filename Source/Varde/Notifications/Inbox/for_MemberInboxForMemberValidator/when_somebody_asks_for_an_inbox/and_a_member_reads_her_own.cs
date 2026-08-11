#if DEBUG
namespace Varde.Notifications.Inbox.for_MemberInboxForMemberValidator.when_somebody_asks_for_an_inbox;

// The path that has to keep working, and the reason it is worth a file of its own: a guard that
// refuses everybody passes every refusal spec beside it. A child reading her own inbox is the whole
// point of the screen, and it is the case a rule written one character wrong — Is negated, or the
// disjunction turned into a conjunction — would break while "a sibling is refused" stayed green.
public class and_a_member_reads_her_own : Specification
{
    readonly MemberId _emily = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;

    void Because() => _result = new MemberInboxForMemberValidator(
        new FakeMemberSession(_emily, MemberRole.Child))
        .Validate(new MemberInboxForMemberParameters(_emily));

    [Fact] void should_let_her_have_it() => Assert.True(_result.IsValid);
}
#endif
