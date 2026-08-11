#if DEBUG
namespace Varde.Notifications.Inbox.for_MemberInboxForMemberValidator.when_somebody_asks_for_an_inbox;

// The helping shape, and the reason the rule is a disjunction rather than "own inbox only". A parent
// sitting beside a seven-year-old goes through what she was told with her; refusing that would push
// the household back to handing the tablet over, which is the thing the signed-in session exists to
// make unnecessary. MarkReadValidator and MarkAllReadValidator already admit exactly this shape on
// the write side, and a read rule stricter than the write rule would let a parent clear an inbox they
// were not allowed to look at.
public class and_a_parent_reads_a_childs : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mamma = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;
    FluentValidation.Results.ValidationResult _administrator = null!;

    void Because()
    {
        _result = new MemberInboxForMemberValidator(
            new FakeMemberSession(_mamma, MemberRole.Parent))
            .Validate(new MemberInboxForMemberParameters(_emily));

        // Authority, not age: an Administrator is a parent for every rule in this app, and IsParent is
        // what says so. Asserted rather than assumed, because the disjunction reads as if it were
        // about the Parent role alone.
        _administrator = new MemberInboxForMemberValidator(
            new FakeMemberSession(_mamma, MemberRole.Administrator))
            .Validate(new MemberInboxForMemberParameters(_emily));
    }

    [Fact] void should_let_a_parent_read_the_childs_inbox() => Assert.True(_result.IsValid);

    [Fact] void should_let_an_administrator_read_it_too() => Assert.True(_administrator.IsValid);
}
#endif
