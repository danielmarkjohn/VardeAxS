#if DEBUG
using SetPreference = Varde.Notifications.Preferences.Set.Set;

namespace Varde.Notifications.Preferences.Set.when_setting_a_preference;

public class and_a_parent_turns_completions_off : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<SetPreference> _scenario = new();
    CommandResult _result = null!;

    void Establish() => _scenario.AsMember(_mum, MemberRole.Parent);

    async Task Because() =>
        _result = await _scenario.Execute(
            new SetPreference(_mum, NotificationKind.ChoreCompleted, false));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    [Fact] async Task should_record_the_choice_on_the_members_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<NotificationPreferenceSet>(
            _mum,
            @event => @event.Kind == NotificationKind.ChoreCompleted && !@event.Enabled);

    [Fact] async Task should_append_nothing_besides_the_choice() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
