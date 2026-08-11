#if DEBUG
namespace Varde.Household.Members.Preferences.for_MemberPreferences.when_a_member_has_never_changed_anything;

public class and_they_are_a_child : Specification
{
    readonly MemberId _emily = MemberId.New();
    MemberPreferences _preferences;

    void Because() => _preferences = Presentation.Default(_emily, MemberRole.Child);

    /// <summary>
    /// The assertion this whole file exists for.
    /// </summary>
    /// <remarks>
    /// A streak is the only mechanic in the app that gets harder every day you succeed: on day 40 the
    /// cost of one bad day is 40 days. It penalises exactly the days when capacity is lowest, and it
    /// is the one mechanic that violates the product's own constitution that nothing can decrease —
    /// it is a quantity that can only be destroyed, by a single miss.
    /// <para>
    /// It stays in the model because some people genuinely love a streak. It is off here because it
    /// has to be a thing you choose to take on rather than the thing the app hands you on day one.
    /// If this goes red because somebody flipped the default, that is the whole ruling being undone
    /// — see <c>Planning/Decisions/DECIDED-D11-*</c> before changing it.
    /// </para>
    /// </remarks>
    [Fact] void should_not_have_taken_the_streak_on() => Assert.False(_preferences.ShowStreak);

    // The counterpart: levels are a monotonic record of what you did, so they are on. Nothing here
    // can decrease, nothing expires, and there is no target to fall short of.
    [Fact] void should_be_in_the_levelling_game() => Assert.True(_preferences.ShowLevels);

    // Event cues over clock cues for a child: "after breakfast" is remembered where "08:15" is not.
    [Fact] void should_read_time_as_a_routine_anchor() =>
        Assert.Equal(TimeDisplay.Anchor, _preferences.TimeDisplay);

    // A preview of what levelling up makes possible is information a child wants; a lock nobody
    // knows about motivates nobody.
    [Fact] void should_show_what_is_coming() => Assert.True(_preferences.ShowLockedWork);

    // The quiet tier, not the full one. The floating "+18 xp" carries no information the card and
    // the header do not already show, and it is the most aversive motion class in the app.
    [Fact] void should_celebrate_quietly() =>
        Assert.Equal(CelebrationLevel.Quiet, _preferences.Celebration);

    // Blåbær, and deliberately not a guess at what a seven-year-old would like. The app holds no
    // opinion about whose taste is whose; every member starts on the app as it has always looked and
    // changes it if she wants to. All four looks are free to everybody from the first day.
    [Fact] void should_be_drawn_in_blabaer() => Assert.Equal(Look.Blueberry, _preferences.Look);
}
#endif
