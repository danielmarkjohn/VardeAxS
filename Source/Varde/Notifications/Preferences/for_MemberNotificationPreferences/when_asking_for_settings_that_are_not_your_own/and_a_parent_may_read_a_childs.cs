#if DEBUG
using Varde.Notifications.given;

namespace Varde.Notifications.Preferences.for_MemberNotificationPreferences.when_asking_for_settings_that_are_not_your_own;

// The settings screen is routed parent-only today, so this is not a nicety — it is the only shape in
// which the query is currently reached at all. A rule of "own settings only" would have been correct
// in the abstract and would have taken the screen off the wall.
public class and_a_parent_may_read_a_childs : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mum = MemberId.New();
    HouseholdReadModels _household = null!;
    MemberNotificationPreferences _settings = null!;

    void Establish() =>
        _household = new HouseholdReadModels()
            .WithPreferences(new MemberNotificationPreferences(
                _emily,
                [new NotificationPreference(NotificationKind.RewardSettled, false)]));

    async Task Because() =>
        _settings = await MemberNotificationPreferences.ForMember(
            _emily,
            _household.Reading,
            new FakeMemberSession(_mum, MemberRole.Parent));

    [Fact] void should_answer_with_the_childs_id_rather_than_the_parents() =>
        Assert.Equal(_emily, _settings.Id);

    [Fact] void should_report_what_the_child_chose_rather_than_the_default() =>
        Assert.False(_settings.Choices.First(choice => choice.Kind == NotificationKind.RewardSettled).Enabled);
}
#endif
