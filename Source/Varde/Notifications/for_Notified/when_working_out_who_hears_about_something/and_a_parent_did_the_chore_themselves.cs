#if DEBUG
namespace Varde.Notifications.for_Notified.when_working_out_who_hears_about_something;

public class and_a_parent_did_the_chore_themselves : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    readonly MemberId _emily = MemberId.New();

    // Parents do chores too — that is what makes it a family board — and an app that pings you about
    // what you just tapped teaches you to ignore it within a week.
    [Fact] void should_not_tell_the_parent_about_their_own_completion() =>
        Assert.False(Notified.Reaches(NotificationKind.ChoreCompleted, _mum, _mum, MemberRole.Parent));

    [Fact] void should_still_tell_the_other_parent() =>
        Assert.True(Notified.Reaches(NotificationKind.ChoreCompleted, _mum, _dad, MemberRole.Parent));

    [Fact] void should_not_tell_a_child_about_a_parents_completion() =>
        Assert.False(Notified.Reaches(NotificationKind.ChoreCompleted, _mum, _emily, MemberRole.Child));

    // A settlement is the one kind addressed to the member it is about.
    [Fact] void should_tell_the_member_who_was_paid() =>
        Assert.True(Notified.Reaches(NotificationKind.RewardSettled, _emily, _emily, MemberRole.Child));

    [Fact] void should_not_tell_a_parent_that_somebody_else_was_paid() =>
        Assert.False(Notified.Reaches(NotificationKind.RewardSettled, _emily, _mum, MemberRole.Parent));

    // Joining is the one kind the whole household hears about — the member picker changing under a
    // seven-year-old with no explanation is worse than a line saying who arrived.
    [Fact] void should_tell_everybody_else_that_somebody_joined() =>
        Assert.True(Notified.Reaches(NotificationKind.MemberJoined, _emily, _mum, MemberRole.Parent));

    [Fact] void should_not_welcome_a_member_to_their_own_household() =>
        Assert.False(Notified.Reaches(NotificationKind.MemberJoined, _emily, _emily, MemberRole.Child));

    // There is no kind for something that did not happen, so an unset kind reaches nobody rather
    // than falling through to some default audience.
    [Fact] void should_tell_nobody_about_a_kind_that_was_never_set() =>
        Assert.False(Notified.Reaches(NotificationKind.None, _emily, _mum, MemberRole.Parent));
}
#endif
