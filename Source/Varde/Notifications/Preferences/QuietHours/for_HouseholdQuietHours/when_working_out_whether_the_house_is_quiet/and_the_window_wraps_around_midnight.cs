#if DEBUG
namespace Varde.Notifications.Preferences.QuietHours.for_HouseholdQuietHours
    .when_working_out_whether_the_house_is_quiet;

public class and_the_window_wraps_around_midnight : Specification
{
    readonly HouseholdQuietHours _night =
        new(HouseholdQuietHours.Stream.Value, new QuietHour(21), new QuietHour(7));

    readonly HouseholdQuietHours _schoolDay =
        new(HouseholdQuietHours.Stream.Value, new QuietHour(9), new QuietHour(14));

    [Fact] void should_be_quiet_at_the_hour_it_starts() => Assert.True(_night.Covers(21));

    [Fact] void should_be_quiet_after_midnight() => Assert.True(_night.Covers(2));

    [Fact] void should_be_quiet_in_the_last_hour_before_it_ends() => Assert.True(_night.Covers(6));

    [Fact] void should_not_be_quiet_at_the_hour_it_ends() => Assert.False(_night.Covers(7));

    [Fact] void should_not_be_quiet_in_the_afternoon() => Assert.False(_night.Covers(17));

    [Fact] void should_handle_a_window_that_does_not_wrap() => Assert.True(_schoolDay.Covers(11));

    [Fact] void should_leave_the_evening_loud_for_a_daytime_window() => Assert.False(_schoolDay.Covers(20));

    // Quiet by default, out of the box. A first install that pings a wall tablet at 23:00 is a
    // household that turns notifications off the next morning.
    [Fact] void should_be_quiet_at_night_before_anybody_has_chosen_anything() =>
        Assert.True(HouseholdQuietHours.Default.Covers(23));
}
#endif
