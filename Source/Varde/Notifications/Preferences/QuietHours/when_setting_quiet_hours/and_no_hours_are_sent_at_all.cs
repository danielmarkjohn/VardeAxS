#if DEBUG
using SetQuietHours = Varde.Notifications.Preferences.QuietHours.QuietHours;

namespace Varde.Notifications.Preferences.QuietHours.when_setting_quiet_hours;

// Omitted hours come back as a rejection rather than as an exception.
//
// ⚠️ Arc answers a missing concept before the validator is reached, so
// QuietHours_MustNotStartAndEndTogether never fires on this path and is deliberately not asserted —
// the caller gets Arc's hardcoded English "The value is required." instead. The mutation that
// established this is recorded on Rewards/PayOut's twin of this spec.
public class and_no_hours_are_sent_at_all : Specification
{
    readonly CommandScenario<SetQuietHours> _scenario = new();
    CommandResult _result = null!;

    void Establish() => _scenario.AsRole(MemberRole.Parent);

    async Task Because() => _result = await _scenario.Validate(new SetQuietHours(null!, null!));

    [Fact] void should_not_succeed() => _result.ShouldNotBeSuccessful();

    [Fact] void should_turn_it_down_on_a_rule_rather_than_on_the_validator_falling_over() =>
        _result.ShouldHaveValidationErrorBecauseOf(ValidationResultReason.Rule);

    [Fact] void should_not_throw_out_of_the_validator() => _result.ShouldNotHaveExceptions();
}
#endif
