#if DEBUG
using SetPreferences = Varde.Household.Members.Preferences.Set.Set;

namespace Varde.Household.Members.Preferences.Set.when_setting_preferences;

/// <summary>
/// A child changing the colours her own app is drawn in.
/// </summary>
/// <remarks>
/// A Child, deliberately, and executing rather than validating: a look is the one cheerful setting in
/// the panel and it belongs to whoever is looking at the screen. If this ever needs a parent to
/// perform it, the feature has become the opposite of what it is for.
/// </remarks>
public class and_a_member_picks_her_own_look : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<SetPreferences> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child);

    async Task Because() => _result = await _scenario.Execute(
        new SetPreferences(
            _emily,
            CelebrationLevel.Quiet,
            MotionPreference.FromSystem,
            Palette.LowStimulus,
            Look.Rose,
            TimeDisplay.Anchor,
            StepVisibility.OnTap,
            BoardCap.Default,
            BoardOrder.Household,
            ShowLevels: true,
            ShowStreak: false,
            ShowLockedWork: true,
            ShowMoneyWaiting: true,
            TickSteps: false));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_look_she_picked() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MemberPresentationSet>(
            _emily,
            @event => @event.Look == Look.Rose);

    /// <summary>
    /// The assertion that keeps the two colour axes apart.
    /// </summary>
    /// <remarks>
    /// She asked for pink AND for the quiet palette in the same breath, and both are recorded. If a
    /// later change fuses <c>Look</c> into <c>Palette</c>, this is what goes red — and what that
    /// change would really be doing is telling a child who needs low stimulus to choose between her
    /// sensory need and her taste.
    /// </remarks>
    [Fact] async Task should_let_her_have_pink_and_quiet_at_the_same_time() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MemberPresentationSet>(
            _emily,
            @event => @event.Look == Look.Rose && @event.Palette == Palette.LowStimulus);
}
#endif
