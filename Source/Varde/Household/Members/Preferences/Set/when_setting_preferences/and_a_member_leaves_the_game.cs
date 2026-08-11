#if DEBUG
using SetPreferences = Varde.Household.Members.Preferences.Set.Set;

namespace Varde.Household.Members.Preferences.Set.when_setting_preferences;

public class and_a_member_leaves_the_game : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly CommandScenario<SetPreferences> _scenario = new();
    CommandResult _result;

    void Establish() => _scenario.AsMember(_emily, MemberRole.Child);

    async Task Because() => _result = await _scenario.Execute(
        new SetPreferences(
            _emily,
            CelebrationLevel.Still,
            MotionPreference.Reduced,
            Palette.LowStimulus,
            Look.Blueberry,
            TimeDisplay.Anchor,
            StepVisibility.Never,
            BoardCap.Default,
            BoardOrder.Mine,
            ShowLevels: false,
            ShowStreak: false,
            ShowLockedWork: false,
            ShowMoneyWaiting: true,
            TickSteps: false));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_every_dimension_at_once() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<MemberPresentationSet>(
            _emily,
            @event =>
                @event.Celebration == CelebrationLevel.Still &&
                @event.Motion == MotionPreference.Reduced &&
                @event.Palette == Palette.LowStimulus &&
                @event.Steps == StepVisibility.Never &&
                @event.BoardOrder == BoardOrder.Mine &&
                !@event.ShowLevels &&
                !@event.ShowStreak &&
                @event.ShowMoneyWaiting);

    // Leaving the levelling game is a presentation choice and nothing else. No experience is
    // surrendered and no total is reset — turning levels back on has to restore the exact level the
    // member would have had, which it can only do if nothing else was appended here.
    [Fact] async Task should_append_nothing_that_costs_the_member_anything() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
