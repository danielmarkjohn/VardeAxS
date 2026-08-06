#if DEBUG
namespace Varde.Notifications.Preferences.for_MemberNotificationPreferences.when_nobody_has_chosen_anything;

public class and_the_defaults_follow_who_can_act : Specification
{
    readonly MemberId _member = MemberId.New();
    MemberNotificationPreferences _unspoken = null!;
    MemberNotificationPreferences _completionsTurnedOff = null!;

    void Establish()
    {
        _unspoken = MemberNotificationPreferences.Unspoken(_member);
        _completionsTurnedOff = new MemberNotificationPreferences(
            _member,
            [new NotificationPreference(NotificationKind.ChoreCompleted, false)]);
    }

    // Parents get the two facts that put something on a follow-up list.
    [Fact] void should_tell_a_parent_about_completions() =>
        Assert.True(_unspoken.WantsToHearAbout(NotificationKind.ChoreCompleted, MemberRole.Parent));

    [Fact] void should_tell_a_parent_about_claims() =>
        Assert.True(_unspoken.WantsToHearAbout(NotificationKind.RewardClaimed, MemberRole.Parent));

    // A child gets the fact that closes the loop for them, and neither of the parents' two.
    [Fact] void should_tell_a_child_about_settlements() =>
        Assert.True(_unspoken.WantsToHearAbout(NotificationKind.RewardSettled, MemberRole.Child));

    [Fact] void should_not_tell_a_child_about_completions() =>
        Assert.False(_unspoken.WantsToHearAbout(NotificationKind.ChoreCompleted, MemberRole.Child));

    [Fact] void should_not_tell_a_child_about_claims() =>
        Assert.False(_unspoken.WantsToHearAbout(NotificationKind.RewardClaimed, MemberRole.Child));

    // A stated answer beats the default, and only for the kind it was stated about.
    [Fact] void should_let_a_stated_answer_win() =>
        Assert.False(_completionsTurnedOff.WantsToHearAbout(
            NotificationKind.ChoreCompleted,
            MemberRole.Parent));

    [Fact] void should_leave_the_other_kinds_on_their_defaults() =>
        Assert.True(_completionsTurnedOff.WantsToHearAbout(
            NotificationKind.RewardClaimed,
            MemberRole.Parent));
}
#endif
