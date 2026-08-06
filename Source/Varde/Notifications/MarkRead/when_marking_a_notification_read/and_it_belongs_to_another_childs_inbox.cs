#if DEBUG
using MarkReadNotification = Varde.Notifications.MarkRead.MarkRead;

namespace Varde.Notifications.MarkRead.when_marking_a_notification_read;

public class and_it_belongs_to_another_childs_inbox : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    readonly CommandScenario<MarkReadNotification> _scenario = new();
    CommandResult _result = null!;

    // The role is set even though this spec expects a rejection: validation runs behind the
    // authorization filter, so a spec that omits it is denied before the ownership rule is reached
    // and passes for the wrong reason.
    void Establish() => _scenario.AsMember(_oskar, MemberRole.Child);

    async Task Because() =>
        _result = await _scenario.Validate(new MarkReadNotification(_emily, new NotificationId(7)));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_have_validation_errors() => _result.ShouldHaveValidationErrors();
}
#endif
