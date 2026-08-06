#if DEBUG
using SetQuietHours = Varde.Notifications.Preferences.QuietHours.QuietHours;

namespace Varde.Notifications.Preferences.QuietHours.when_setting_quiet_hours;

public class and_they_cover_the_night : Specification
{
    readonly CommandScenario<SetQuietHours> _scenario = new();
    CommandResult _result = null!;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() =>
        _result = await _scenario.Execute(new SetQuietHours(new QuietHour(22), new QuietHour(7)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // A household setting, so it goes on the one well-known stream rather than on any member's.
    [Fact] async Task should_record_it_on_the_household_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<QuietHoursSet>(
            HouseholdQuietHours.Stream,
            @event => @event.From.Value == 22 && @event.Until.Value == 7);
}
#endif
