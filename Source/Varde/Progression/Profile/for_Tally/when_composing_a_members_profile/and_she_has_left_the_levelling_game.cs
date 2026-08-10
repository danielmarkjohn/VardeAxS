#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_composing_a_members_profile;

/// <summary>
/// The level and the experience are not merely hidden — they are not sent.
/// </summary>
/// <remarks>
/// A level a member switched off that still arrives in the payload is a level that is one careless
/// component away from being on screen, and it is in the browser's memory on a shared kitchen tablet
/// either way. <c>ShowsLevels</c> is what tells a reader the zero is a silence rather than a score.
/// See <c>Planning/Decisions/DECIDED-D11-*</c>.
/// </remarks>
public class and_she_has_left_the_levelling_game : given.a_member_with_something_to_show
{
    MemberProfile _profile;

    void Because() => _profile = Tally.For(
        Member,
        Standing,
        CompletionLog,
        Preferences(showLevels: false, showStreak: false),
        Today);

    [Fact] void should_send_the_starting_level_rather_than_the_one_she_reached() =>
        Assert.Equal(1, _profile.Level.Value);

    [Fact] void should_send_no_experience_at_all() =>
        Assert.Equal(0, _profile.TotalExperience.Value);

    [Fact] void should_send_no_progress_through_the_level() =>
        Assert.Equal(0, _profile.ProgressThroughLevel);

    [Fact] void should_say_the_zero_is_a_silence_rather_than_a_score() =>
        Assert.False(_profile.ShowsLevels);

    // The half of D11 that costs something if it is got backwards. Leaving the game is a
    // presentation choice: no experience is surrendered, and turning levels back on has to restore
    // the exact level she would have had — which it can only do if nothing was given up here.
    [Fact] void should_leave_every_krone_she_is_owed_alone() =>
        Assert.Equal(30, _profile.Owed.Value);

    [Fact] void should_leave_what_she_has_earned_alone() =>
        Assert.Equal(50, _profile.TotalEarned.Value);

    // Opting out of the game does not erase what she actually did. The count is a fact about her
    // day, not a score in a system she has left.
    [Fact] void should_still_count_what_she_got_done_today() =>
        Assert.Equal(1, _profile.ChoresDoneToday);
}
#endif
