#if DEBUG
namespace Varde.Notifications.for_Notified.when_working_out_who_hears_about_something;

// pi-lens-ignore: lsp:CS0246
public class and_a_parent_did_the_chore_themselves : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    readonly MemberId _emily = MemberId.New();

    // Parents do chores too — that is what makes it a family board — and an app that pings you about
    // what you just tapped teaches you to ignore it within a week.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_tell_the_parent_about_their_own_completion() => Assert.False(Notified.Reaches(NotificationKind.ChoreCompleted, _mum, _mum, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_still_tell_the_other_parent() => Assert.True(Notified.Reaches(NotificationKind.ChoreCompleted, _mum, _dad, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_tell_a_child_about_a_parents_completion() => Assert.False(Notified.Reaches(NotificationKind.ChoreCompleted, _mum, _emily, MemberRole.Child));

    // A settlement is the one kind addressed to the member it is about.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_the_member_who_was_paid() => Assert.True(Notified.Reaches(NotificationKind.RewardSettled, _emily, _emily, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_tell_a_parent_that_somebody_else_was_paid() => Assert.False(Notified.Reaches(NotificationKind.RewardSettled, _emily, _mum, MemberRole.Parent));

    // Joining is the one kind the whole household hears about — the member picker changing under a
    // seven-year-old with no explanation is worse than a line saying who arrived.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_everybody_else_that_somebody_joined() => Assert.True(Notified.Reaches(NotificationKind.MemberJoined, _emily, _mum, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_welcome_a_member_to_their_own_household() => Assert.False(Notified.Reaches(NotificationKind.MemberJoined, _emily, _emily, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_everybody_else_when_a_member_steps_back() => Assert.True(Notified.Reaches(NotificationKind.MemberSteppedBack, _emily, _mum, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_everybody_else_when_a_member_rejoins() => Assert.True(Notified.Reaches(NotificationKind.MemberRejoined, _emily, _dad, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_a_member_when_their_own_role_changes() => Assert.True(Notified.Reaches(NotificationKind.MemberRoleChanged, _emily, _emily, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_tell_somebody_else_about_the_role_change() => Assert.False(Notified.Reaches(NotificationKind.MemberRoleChanged, _emily, _mum, MemberRole.Parent));

    // A task assignment is addressed only to the new owner. It never becomes a household feed.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_the_member_who_received_a_task() => Assert.True(Notified.Reaches(NotificationKind.TaskAssigned, _mum, _mum, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_tell_anybody_else_about_the_assignment() => Assert.False(Notified.Reaches(NotificationKind.TaskAssigned, _mum, _dad, MemberRole.Parent));

    // There is no kind for something that did not happen, so an unset kind reaches nobody rather
    // than falling through to some default audience.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_nobody_about_a_kind_that_was_never_set() => Assert.False(Notified.Reaches(NotificationKind.None, _emily, _mum, MemberRole.Parent));
}
#endif
