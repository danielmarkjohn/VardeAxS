#if DEBUG
using SetPreferences = Varde.Household.Members.Preferences.Set.Set;

namespace Varde.Household.Members.Preferences.Set.when_setting_preferences;

/// <summary>
/// The round trip a member with a pre-look stored record actually makes, end to end.
/// </summary>
/// <remarks>
/// <c>for_MemberPreferences/when_a_preference_was_stored_before_looks_existed</c> proves the read
/// model normalises. This proves the thing that matters to a person: that the value it normalises to
/// is one the validator will accept back.
/// <para>
/// The two halves have to be specified together because the defect only exists across the join. The
/// read is fine on its own — <c>Look.None</c> is a perfectly ordinary value to hold. The validator is
/// fine on its own — refusing an unset enum is what the other six rules do. It is the panel handing
/// back what it was given that turns the pair into a member who cannot save anything, and neither
/// half's own spec can see it.
/// </para>
/// </remarks>
public class and_a_look_was_never_chosen : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<SetPreferences> _scenario = new();
    CommandResult _result;

    // Exactly what materializes out of a MemberPresentationSet written before the field existed: a
    // look of None, positionally, straight into the record's backing field.
    MemberPreferences Stored => new(
        _emily,
        CelebrationLevel.Quiet,
        MotionPreference.FromSystem,
        Palette.Standard,
        Look.None,
        TimeDisplay.Anchor,
        StepVisibility.OnTap,
        BoardCap.Default,
        BoardOrder.Household,
        ShowLevels: true,
        ShowStreak: false,
        ShowLockedWork: true,
        ShowMoneyWaiting: true,
        TickSteps: false);

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child);

    // The panel sends the whole record back with one dimension moved — here, the streak. It does not
    // touch the look, and it has no idea the look is the interesting part.
    async Task Because() => _result = await _scenario.Execute(
        new SetPreferences(
            _emily,
            Stored.Celebration,
            Stored.Motion,
            Stored.Palette,
            Stored.Look,
            Stored.TimeDisplay,
            Stored.Steps,
            Stored.BoardCap,
            Stored.BoardOrder,
            ShowLevels: Stored.ShowLevels,
            ShowStreak: true,
            ShowLockedWork: Stored.ShowLockedWork,
            ShowMoneyWaiting: Stored.ShowMoneyWaiting,
            TickSteps: Stored.TickSteps));

    /// <summary>
    /// The assertion this file exists for.
    /// </summary>
    /// <remarks>
    /// Red here means a member who has ever saved a preference can no longer save one — refused over
    /// a field she has never seen, on the screen she opened to turn her streak on.
    /// </remarks>
    [Fact] void should_let_her_save() => _result.ShouldBeSuccessful();

    // And what lands is a real look rather than the sentinel travelling on into a new event, which
    // would leave the next round trip exactly where this one started.
    [Fact] async Task should_record_a_real_look() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MemberPresentationSet>(
            _emily,
            @event => @event.Look == Look.Blueberry);
}
#endif
