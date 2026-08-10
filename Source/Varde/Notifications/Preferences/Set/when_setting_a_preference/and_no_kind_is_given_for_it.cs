#if DEBUG
using SetPreference = Varde.Notifications.Preferences.Set.Set;

namespace Varde.Notifications.Preferences.Set.when_setting_a_preference;

public class and_no_kind_is_given_for_it : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<SetPreference> _scenario = new();
    CommandResult _result = null!;

    void Establish() => _scenario.AsMember(_mum, MemberRole.Parent);

    async Task Because() =>
        _result = await _scenario.Validate(new SetPreference(_mum, NotificationKind.None, true));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_ask_which_kind_of_notice_it_is_about() =>
        _result.ShouldHaveValidationErrorFor(NotificationsMessages.Preferences_KindMustBeChosen);
}
#endif
