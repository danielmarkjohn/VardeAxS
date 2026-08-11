#if DEBUG
using SetPreferences = Varde.Household.Members.Preferences.Set.Set;

namespace Varde.Household.Members.Preferences.Set.when_setting_preferences;

public class and_a_sibling_tries_to_set_someone_elses : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _herBrother = MemberId.New();
    readonly CommandScenario<SetPreferences> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_herBrother, MemberRole.Child);

    async Task Because() => _result = await _scenario.Validate(
        new SetPreferences(
            _emily,
            CelebrationLevel.Full,
            MotionPreference.FromSystem,
            Palette.Standard,
            Look.Blueberry,
            TimeDisplay.Anchor,
            StepVisibility.OnTap,
            BoardCap.Default,
            BoardOrder.Household,
            ShowLevels: true,
            ShowStreak: true,
            ShowLockedWork: true,
            ShowMoneyWaiting: true,
            TickSteps: false));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    // How a member's own board is presented is theirs. A sibling switching somebody else's streak on
    // would be handing them an obligation they never took on.
    [Fact] void should_say_they_may_only_set_their_own() =>
        _result.ShouldHaveValidationErrorFor(HouseholdMessages.Preferences_MustBeOwnPreferences);
}
#endif
