#if DEBUG
using Varde.Notifications.Digest;

namespace Varde.Notifications.Digest.for_NotificationDigestForMemberValidator.when_somebody_asks_for_a_digest;

// This is the query the inbox screen actually calls, so this is the door a sibling would have walked
// through. Guarding MemberInbox.ForMember alone would shut the route nothing uses and leave the one
// the household actually reaches wide open.
//
// ⚠️ The rule used to be inherited from the composition rather than restated, which was the better
// shape — a rule stated once per caller is one new caller away from being wrong. A QueryValidator
// cannot inherit: Arc binds it by name to one published route's arguments. So the rule is stated three
// times across this module now, and this spec is what keeps this copy of it honest.
public class and_the_grouped_form_refuses_a_sibling_too : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    FluentValidation.Results.ValidationResult _refused = null!;
    FluentValidation.Results.ValidationResult _asHerMother = null!;

    void Because()
    {
        _refused = new NotificationDigestForMemberValidator(
            new FakeMemberSession(_oskar, MemberRole.Child))
            .Validate(new NotificationDigestForMemberParameters(_emily));

        _asHerMother = new NotificationDigestForMemberValidator(
            new FakeMemberSession(_mum, MemberRole.Parent))
            .Validate(new NotificationDigestForMemberParameters(_emily));
    }

    [Fact] void should_refuse_the_sibling() => Assert.False(_refused.IsValid);

    [Fact] void should_say_the_notices_belong_to_somebody_else() =>
        Assert.Contains(
            _refused.Errors,
            error => error.ErrorMessage == NotificationsMessages.Inbox_MustBeOwnInbox);

    [Fact] void should_still_group_it_for_her_mother() => Assert.True(_asHerMother.IsValid);
}
#endif
