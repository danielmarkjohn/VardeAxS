#if DEBUG
namespace Varde.Household.Members.Preferences.for_MemberPreferences.when_a_member_has_never_changed_anything;

public class and_they_are_a_parent : Specification
{
    readonly MemberId _herFather = MemberId.New();
    MemberPreferences _preferences;

    void Because() => _preferences = MemberPreferences.Default(_herFather, MemberRole.Parent);

    // The streak default is the household's, not the child's. An adult is no better served by a
    // quantity that can only be destroyed than a seven-year-old is.
    [Fact] void should_not_have_taken_the_streak_on() => Assert.False(_preferences.ShowStreak);

    // «Etter middag» cannot be put in a calendar or coordinated with a plumber, and only the adults
    // have to do either.
    [Fact] void should_read_time_with_a_clock_hint() =>
        Assert.Equal(TimeDisplay.AnchorWithClock, _preferences.TimeDisplay);

    // Locked teasers are clutter on a screen somebody uses to run the house.
    [Fact] void should_leave_locked_work_off_the_board() => Assert.False(_preferences.ShowLockedWork);
}
#endif
