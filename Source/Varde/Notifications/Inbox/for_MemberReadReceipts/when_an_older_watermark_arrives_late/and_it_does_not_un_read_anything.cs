#if DEBUG
using Varde.Notifications.MarkAllRead;

namespace Varde.Notifications.Inbox.for_MemberReadReceipts.when_an_older_watermark_arrives_late;

// Two devices clearing the same inbox seconds apart append in whichever order the log settles on.
// The older watermark arriving second is a stale request, not an un-read.
public class and_it_does_not_un_read_anything : Specification
{
    readonly MemberId _mum = MemberId.New();
    ReadModelScenario<MemberReadReceipts> _scenario = null!;

    void Establish() => _scenario = new();

    async Task Because() =>
        await _scenario.Given
            .ForEventSource(_mum)
            .Events(
                new AllNotificationsRead(new NotificationId(40)),
                new AllNotificationsRead(new NotificationId(12)));

    [Fact] void should_keep_the_higher_watermark() =>
        Assert.Equal(40, _scenario.Instance!.ReadThrough.Value);

    [Fact] void should_still_count_everything_below_it_as_read() =>
        Assert.True(_scenario.Instance!.HasRead(new NotificationId(12)));

    [Fact] void should_count_the_watermark_itself_as_read() =>
        Assert.True(_scenario.Instance!.HasRead(new NotificationId(40)));

    [Fact] void should_leave_what_came_after_it_unread() =>
        Assert.False(_scenario.Instance!.HasRead(new NotificationId(41)));
}
#endif
