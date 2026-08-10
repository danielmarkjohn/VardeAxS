#if DEBUG
using SetQuietHours = Varde.Notifications.Preferences.QuietHours.QuietHours;

namespace Varde.Notifications.Preferences.QuietHours.when_setting_quiet_hours;

// A window that starts and ends together means either "always quiet" or "never quiet" depending on
// which way you read it. Rejecting it is better than Covers() picking one silently.
public class and_they_start_and_end_at_the_same_hour : Specification
{
    readonly CommandScenario<SetQuietHours> _scenario = new();
    CommandResult _result = null!;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() =>
        _result = await _scenario.Validate(new SetQuietHours(new QuietHour(22), new QuietHour(22)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_say_the_window_must_not_start_and_end_together() =>
        _result.ShouldHaveValidationErrorFor(NotificationsMessages.QuietHours_MustNotStartAndEndTogether);
}
#endif
