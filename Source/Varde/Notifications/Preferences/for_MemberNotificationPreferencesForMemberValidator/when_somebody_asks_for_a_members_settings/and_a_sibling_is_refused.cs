#if DEBUG
namespace Varde.Notifications.Preferences.for_MemberNotificationPreferencesForMemberValidator.when_somebody_asks_for_a_members_settings;

// The settings a member cannot change were, until a guard existed, settings anybody could read. The
// rule is the disjunction SetValidator next door already enforces on the write side, and it reuses
// that rule's message rather than minting a second one — a household is entitled to one answer to
// "whose are these" rather than two that happen to agree.
public class and_a_sibling_is_refused : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;

    void Because() => _result = new MemberNotificationPreferencesForMemberValidator(
        new FakeMemberSession(_oskar, MemberRole.Child))
        .Validate(new MemberNotificationPreferencesForMemberParameters(_emily));

    [Fact] void should_refuse_the_sibling() => Assert.False(_result.IsValid);

    [Fact] void should_say_the_settings_belong_to_somebody_else() =>
        Assert.Contains(
            _result.Errors,
            error => error.ErrorMessage == NotificationsMessages.Preferences_MustBeOwnPreferences);

    [Fact] void should_hang_the_refusal_on_the_member_that_was_asked_for() =>
        Assert.Contains(
            _result.Errors,
            error => string.Equals(
                error.PropertyName,
                nameof(MemberNotificationPreferencesForMemberParameters.MemberId),
                StringComparison.OrdinalIgnoreCase));
}
#endif
