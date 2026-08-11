#if DEBUG
using SetPreferences = Varde.Household.Members.Preferences.Set.Set;

namespace Varde.Household.Members.Preferences.Set.when_setting_preferences;

/// <summary>
/// A payload that names no look at all — a hand-built request, or a client that has not been told
/// about the field.
/// </summary>
/// <remarks>
/// The rule this asserts is only safe to have because <see cref="MemberPreferences.Look"/> normalises
/// the sentinel away before the panel can ever send it back. Read
/// <c>and_a_look_was_never_chosen.cs</c> beside this one before touching either: on their own, each
/// looks obviously correct, and together they are one member locked out of her own settings.
/// </remarks>
public class and_the_look_is_unset : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<SetPreferences> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child);

    async Task Because() => _result = await _scenario.Validate(
        new SetPreferences(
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
            TickSteps: false));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    // Named, not blanket. A bare "it was rejected" passes just as well when the wrong rule fires,
    // which here would mean the look rule is broken and the palette rule is covering for it.
    [Fact] void should_say_a_look_must_be_chosen() =>
        _result.ShouldHaveValidationErrorFor(HouseholdMessages.Preferences_LookMustBeChosen);
}
#endif
