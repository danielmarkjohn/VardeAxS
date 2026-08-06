#if DEBUG
using Varde.Notifications.MarkRead;

namespace Varde.Notifications.Inbox.for_MemberReadReceipts.when_marking_one_notice_read;

public class and_it_is_remembered_on_its_own : Specification
{
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<MemberReadReceipts> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_mum)
            .Events(
                new NotificationRead(new NotificationId(7)),
                new NotificationRead(new NotificationId(9)),

                // The same receipt twice — two devices, one tap each. It must not turn into two.
                new NotificationRead(new NotificationId(7)));

    [Fact] void should_stand_on_the_readers_own_id() => Assert.Equal(_mum, _scenario.Instance!.Id);

    [Fact] void should_remember_each_notice_once() => Assert.Equal(2, _scenario.Instance!.Read.Count());

    [Fact] void should_count_a_marked_notice_as_read() =>
        Assert.True(_scenario.Instance!.HasRead(new NotificationId(9)));

    [Fact] void should_leave_everything_else_unread() =>
        Assert.False(_scenario.Instance!.HasRead(new NotificationId(8)));

    // Individual receipts say nothing about the watermark: a member who has dealt with two notices
    // out of the middle has not cleared the ones below them.
    [Fact] void should_not_move_the_watermark() =>
        Assert.Equal(NotificationId.NotSet, _scenario.Instance!.ReadThrough);
}
#endif
