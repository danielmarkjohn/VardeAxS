#if DEBUG
using MarkReadNotification = Varde.Notifications.MarkRead.MarkRead;

namespace Varde.Notifications.MarkRead.when_marking_a_notification_read;

public class and_it_is_the_members_own_inbox : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<MarkReadNotification> _scenario = new();
    CommandResult _result = null!;

    void Establish() => _scenario.AsMember(_mum, MemberRole.Parent);

    async Task Because() =>
        _result = await _scenario.Execute(new MarkReadNotification(_mum, new NotificationId(7)));

    [Fact] void should_succeed() => _result.ShouldBeSuccessful();

    // On the reader's own stream, not the notice's. The notice lives on the child's stream, and one
    // parent dismissing it must not hide it from the other.
    [Fact] async Task should_record_the_receipt_on_the_readers_own_stream() =>
        await _scenario.EventSequence.ShouldHaveAppendedEvent<NotificationRead>(
            _mum,
            @event => @event.NotificationId.Value == 7);

    [Fact] async Task should_append_nothing_besides_the_receipt() =>
        await _scenario.EventSequence.ShouldHaveTailSequenceNumber(0);
}
#endif
