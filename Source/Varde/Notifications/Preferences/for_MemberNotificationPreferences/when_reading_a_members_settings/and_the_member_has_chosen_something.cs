#if DEBUG
using Varde.Notifications.given;

namespace Varde.Notifications.Preferences.for_MemberNotificationPreferences.when_reading_a_members_settings;

// What the query composes, which is all this method decides now: the settings come back filed under
// the member they were asked for, and a kind the member has actually answered reports her answer
// rather than the default that would otherwise apply.
//
// ⚠️ This spec used to sit under when_asking_for_settings_that_are_not_your_own and was named
// and_a_parent_may_read_a_childs, because the ownership rule lived in this method's body and the
// spec drove it with a parent's session. The rule now lives in
// MemberNotificationPreferencesForMemberValidator and is specified there, against the published
// route it actually guards. Renaming the folder rather than leaving it was the point: a spec folder
// that names a rule it no longer exercises reads as coverage that is not there.
public class and_the_member_has_chosen_something : Specification
{
    readonly MemberId _emily = MemberId.New();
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
            _household.Reading);

    [Fact] void should_answer_with_the_members_own_id() =>
        Assert.Equal(_emily, _settings.Id);

    [Fact] void should_report_what_the_member_chose_rather_than_the_default() =>
        Assert.False(_settings.Choices.First(choice => choice.Kind == NotificationKind.RewardSettled).Enabled);
}
#endif
