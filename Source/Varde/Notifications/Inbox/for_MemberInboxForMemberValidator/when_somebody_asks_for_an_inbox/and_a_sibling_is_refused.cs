#if DEBUG
namespace Varde.Notifications.Inbox.for_MemberInboxForMemberValidator.when_somebody_asks_for_an_inbox;

// The threat the PIN exists for, on the read side: one child helping herself to what belongs to
// another. A sibling rather than a stranger is the case worth pinning, because it is the one the role
// gate cannot catch — both children hold MemberRole.Child, so [Roles] admits them equally and only
// the session can tell them apart.
//
// This used to be asserted against a NotificationsBelongToAnotherMember thrown from the query body,
// which reached the household as HTTP 500 with an English constant and a stack trace. The rule is the
// same; what changed is that a refused reader is now told, in the language they asked in.
public class and_a_sibling_is_refused : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;

    void Because() => _result = new MemberInboxForMemberValidator(
        new FakeMemberSession(_oskar, MemberRole.Child))
        .Validate(new MemberInboxForMemberParameters(_emily));

    [Fact] void should_refuse_the_sibling() => Assert.False(_result.IsValid);

    // Named rather than blanket. A refusal that asserts only "something went wrong" stays green when a
    // different rule fires, and green when the validator throws and Arc refuses generically.
    [Fact] void should_say_the_notices_belong_to_somebody_else() =>
        Assert.Contains(
            _result.Errors,
            error => error.ErrorMessage == NotificationsMessages.Inbox_MustBeOwnInbox);

    // The refusal names the argument it is about, which is what puts it on the right field when a
    // screen ever renders one. Compared without regard to case on purpose: the casing is Cratis' to
    // decide — it reaches the browser camelCased, as "memberId" — and pinning it here would make a
    // spec about ownership go red over somebody else's serialization convention.
    [Fact] void should_hang_the_refusal_on_the_member_that_was_asked_for() =>
        Assert.Contains(
            _result.Errors,
            error => string.Equals(
                error.PropertyName,
                nameof(MemberInboxForMemberParameters.MemberId),
                StringComparison.OrdinalIgnoreCase));

    // The refusal must not hand back the id it was given. The id the caller asked for is the caller's
    // own input, so repeating it proves nothing and puts a household member's identifier into a
    // message that travels to a browser that was just told it may not have their inbox.
    [Fact] void should_not_name_the_member_in_the_sentence_it_returns() =>
        Assert.DoesNotContain(
            _result.Errors,
            error => error.ErrorMessage.Contains(_emily.Value.ToString(), StringComparison.OrdinalIgnoreCase));
}
#endif
