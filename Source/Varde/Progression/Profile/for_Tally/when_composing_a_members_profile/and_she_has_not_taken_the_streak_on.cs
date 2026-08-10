#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_composing_a_members_profile;

/// <summary>
/// A streak nobody asked for does not exist as a number anywhere in the request.
/// </summary>
/// <remarks>
/// Not an optimisation — <c>StreakOn</c> is cheap. The moment a streak is a number in a payload
/// somebody will render it, and a member who never chose a streak would discover one has been
/// counting all along. She has done something on each of the last two days, so the honest count is
/// two and the answer is still zero.
/// </remarks>
public class and_she_has_not_taken_the_streak_on : given.a_member_with_something_to_show
{
    MemberProfile _profile;

    void Because() => _profile = Tally.For(
        Member,
        Standing,
        CompletionLog,
        Preferences(showLevels: true, showStreak: false),
        Today);

    [Fact] void should_send_no_streak() => Assert.Equal(0, _profile.Streak);

    [Fact] void should_say_the_zero_is_a_silence_rather_than_a_broken_run() =>
        Assert.False(_profile.ShowsStreak);
}
#endif
