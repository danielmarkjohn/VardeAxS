#if DEBUG
namespace Varde.Progression.Profile.for_Tally.when_composing_a_members_profile;

/// <summary>
/// The other side of the switch: with levels on, the real figures travel.
/// </summary>
/// <remarks>
/// Kept beside its sibling deliberately. A composition that zeroed everything unconditionally would
/// satisfy the levels-off spec perfectly, so the pair is what pins the behaviour rather than either
/// one alone.
/// </remarks>
public class and_she_is_still_in_the_levelling_game : given.a_member_with_something_to_show
{
    MemberProfile _profile;

    void Because() => _profile = Tally.For(
        Member,
        Standing,
        CompletionLog,
        Preferences(showLevels: true, showStreak: false),
        Today);

    [Fact] void should_send_the_level_she_has_actually_reached() =>
        Assert.Equal(3, _profile.Level.Value);

    [Fact] void should_send_every_point_she_has_earned() =>
        Assert.Equal(Earned.Value, _profile.TotalExperience.Value);

    [Fact] void should_say_the_figures_are_figures() => Assert.True(_profile.ShowsLevels);
}
#endif
