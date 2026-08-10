#if DEBUG
using MarkReadNotification = Varde.Notifications.MarkRead.MarkRead;

namespace Varde.Notifications.MarkRead.when_marking_a_notification_read;

// An omitted notice comes back as a rejection rather than as an exception.
//
// ⚠️ Arc answers a missing concept before the validator is reached, so
// MarkRead_NotificationMustBeGiven never fires on this path and is deliberately not asserted — the
// caller gets Arc's hardcoded English "The value is required." instead. The mutation that
// established this is recorded on Rewards/PayOut's twin of this spec.
public class and_no_notice_is_named_at_all : Specification
{
    readonly MemberId _mum = MemberId.New();
    readonly CommandScenario<MarkReadNotification> _scenario = new();
    CommandResult _result = null!;

    void Establish() => _scenario.AsMember(_mum, MemberRole.Parent);

    async Task Because() => _result = await _scenario.Validate(new MarkReadNotification(_mum, null!));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();
}
#endif
