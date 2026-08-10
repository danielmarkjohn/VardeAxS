#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_composing_a_members_profile;

/// <summary>
/// A member who wants the streak gets the real count — it stays in the model precisely so that she
/// can.
/// </summary>
/// <remarks>
/// D11 rules on the default, not on the person. Some people genuinely love a streak, and it is a
/// real motivator for some autistic people specifically; it is a thing you choose to take on, not
/// the thing the app hands you on day one.
/// </remarks>
public class and_she_has_taken_the_streak_on : given.a_member_with_something_to_show
{
    MemberProfile _profile;

    void Because() => _profile = Tally.For(
        Member,
        Standing,
        CompletionLog,
        Preferences(showLevels: true, showStreak: true),
        Today);

    // Yesterday and today, counted back from today.
    [Fact] void should_count_both_days_she_has_kept_going() => Assert.Equal(2, _profile.Streak);

    [Fact] void should_say_the_number_is_a_number() => Assert.True(_profile.ShowsStreak);
}
#endif
