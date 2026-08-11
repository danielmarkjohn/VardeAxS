#if DEBUG
namespace Varde.Notifications.Inbox.for_UnreadNotificationsCountForMemberValidator.when_somebody_asks_how_many_are_waiting;

// The count has its own route, so it is its own way in — and a number is enough on its own. "Oskar
// has four things waiting" is a fact about somebody else's week that nobody asked to publish.
//
// ⚠️ It used to be guarded by composition: it counts the inbox by building it, so the check inside
// MemberInbox.ForMember covered it for free. A QueryValidator cannot be inherited that way — Arc binds
// one to the arguments of one published route by name — so this route now carries a guard of its own,
// and this spec is what keeps it. Deleting UnreadNotificationsCountForMemberValidator would reopen the
// badge while the inbox and the digest stayed shut, and nothing else in the tree would go red.
public class and_the_badge_on_the_nav_is_refused_as_well : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    FluentValidation.Results.ValidationResult _refused = null!;
    FluentValidation.Results.ValidationResult _herOwn = null!;

    void Because()
    {
        _refused = new UnreadNotificationsCountForMemberValidator(
            new FakeMemberSession(_oskar, MemberRole.Child))
            .Validate(new UnreadNotificationsCountForMemberParameters(_emily));

        _herOwn = new UnreadNotificationsCountForMemberValidator(
            new FakeMemberSession(_emily, MemberRole.Child))
            .Validate(new UnreadNotificationsCountForMemberParameters(_emily));
    }

    [Fact] void should_refuse_to_count_a_siblings_inbox() => Assert.False(_refused.IsValid);

    [Fact] void should_say_the_notices_belong_to_somebody_else() =>
        Assert.Contains(
            _refused.Errors,
            error => error.ErrorMessage == NotificationsMessages.Inbox_MustBeOwnInbox);

    [Fact] void should_still_count_the_members_own() => Assert.True(_herOwn.IsValid);
}
#endif
