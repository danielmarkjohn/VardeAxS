#if DEBUG
namespace Varde.Notifications.Preferences.for_MemberNotificationPreferences.when_nobody_has_chosen_anything;

// pi-lens-ignore: lsp:CS0246
public class and_the_defaults_follow_who_can_act : Specification
{
    readonly MemberId _member = MemberId.New();
    MemberNotificationPreferences _unspoken = null!;
    MemberNotificationPreferences _completionsTurnedOff = null!;

    void Establish()
    {
        _unspoken = Answers.Unspoken(_member);
        _completionsTurnedOff = new MemberNotificationPreferences(
            _member,
            [new NotificationPreference(NotificationKind.ChoreCompleted, false)]);
    }

    // Parents get the two facts that put something on a follow-up list.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_a_parent_about_completions() => Assert.True(_unspoken.WantsToHearAbout(NotificationKind.ChoreCompleted, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_a_parent_about_claims() => Assert.True(_unspoken.WantsToHearAbout(NotificationKind.RewardClaimed, MemberRole.Parent));

    // A child gets the fact that closes the loop for them, and neither of the parents' two.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_a_child_about_settlements() => Assert.True(_unspoken.WantsToHearAbout(NotificationKind.RewardSettled, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_tell_a_child_about_completions() => Assert.False(_unspoken.WantsToHearAbout(NotificationKind.ChoreCompleted, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_tell_a_child_about_claims() => Assert.False(_unspoken.WantsToHearAbout(NotificationKind.RewardClaimed, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_a_child_when_somebody_steps_back() => Assert.True(_unspoken.WantsToHearAbout(NotificationKind.MemberSteppedBack, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_a_parent_when_somebody_rejoins() => Assert.True(_unspoken.WantsToHearAbout(NotificationKind.MemberRejoined, MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_a_member_about_their_new_role() => Assert.True(_unspoken.WantsToHearAbout(NotificationKind.MemberRoleChanged, MemberRole.Child));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_tell_every_member_about_a_task_given_to_them() => Assert.True(_unspoken.WantsToHearAbout(NotificationKind.TaskAssigned, MemberRole.Child));

    // A stated answer beats the default, and only for the kind it was stated about.
    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_let_a_stated_answer_win() => Assert.False(_completionsTurnedOff.WantsToHearAbout(
        NotificationKind.ChoreCompleted,
        MemberRole.Parent));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_leave_the_other_kinds_on_their_defaults() => Assert.True(_completionsTurnedOff.WantsToHearAbout(
        NotificationKind.RewardClaimed,
        MemberRole.Parent));
}
#endif
