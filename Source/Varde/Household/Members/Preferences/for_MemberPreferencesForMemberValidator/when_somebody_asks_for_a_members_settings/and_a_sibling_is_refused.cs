#if DEBUG
namespace Varde.Household.Members.Preferences.for_MemberPreferencesForMemberValidator.when_somebody_asks_for_a_members_settings;

// The defect this validator exists for, and it was live: signed in as a Child on the seeded
// household, asking for a parent's settings answered HTTP 200 with the whole document. The remarks
// on the query had claimed this rule since the slice was written.
//
// A sibling rather than a parent is the case worth pinning, because it is the one the role gate
// cannot catch: both children hold MemberRole.Child, so [Roles] admits them equally and only the
// session can tell them apart.
public class and_a_sibling_is_refused : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _oskar = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;

    void Because() => _result = new MemberPreferencesForMemberValidator(
        new FakeMemberSession(_oskar, MemberRole.Child))
        .Validate(new MemberPreferencesForMemberParameters(_emily));

    [Fact] void should_refuse_the_sibling() => Assert.False(_result.IsValid);

    // Named rather than blanket. A refusal that asserts only "something went wrong" stays green when
    // a different rule fires, and there is nothing else in this validator for it to have been.
    [Fact] void should_say_the_settings_belong_to_somebody_else() =>
        Assert.Contains(
            _result.Errors,
            error => error.ErrorMessage == HouseholdMessages.Preferences_MustBeOwnPreferences);

    // The refusal names the argument it is about, which is what puts it on the right field when a
    // screen ever renders one of these. Compared without regard to case on purpose: the casing is
    // Cratis' to decide — it reaches the browser camelCased, as "memberId" — and pinning it here
    // would make a spec about ownership go red over somebody else's serialization convention.
    [Fact] void should_hang_the_refusal_on_the_member_that_was_asked_for() =>
        Assert.Contains(
            _result.Errors,
            error => string.Equals(
                error.PropertyName,
                nameof(MemberPreferencesForMemberParameters.MemberId),
                StringComparison.OrdinalIgnoreCase));
}
#endif
