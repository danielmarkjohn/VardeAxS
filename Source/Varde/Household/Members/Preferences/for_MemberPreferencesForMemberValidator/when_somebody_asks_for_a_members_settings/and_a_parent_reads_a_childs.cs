#if DEBUG
namespace Varde.Household.Members.Preferences.for_MemberPreferencesForMemberValidator.when_somebody_asks_for_a_members_settings;

// The second admitted caller, and the one that has to keep working: turning a young child's
// celebration down after watching her flinch at it is a legitimate thing for a parent to do, and
// SetValidator next door already admits exactly this shape on the write side. A read rule stricter
// than the write rule would let a parent change a setting they were not allowed to look at.
public class and_a_parent_reads_a_childs : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mamma = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;
    FluentValidation.Results.ValidationResult _administrator = null!;

    void Because()
    {
        _result = new MemberPreferencesForMemberValidator(
            new FakeMemberSession(_mamma, MemberRole.Parent))
            .Validate(new MemberPreferencesForMemberParameters(_emily));

        // Authority, not age: an Administrator is a parent for every rule in this app, and IsParent
        // is what says so. Asserted rather than assumed, because the disjunction reads as if it were
        // about the Parent role alone.
        _administrator = new MemberPreferencesForMemberValidator(
            new FakeMemberSession(_mamma, MemberRole.Administrator))
            .Validate(new MemberPreferencesForMemberParameters(_emily));
    }

    [Fact] void should_let_a_parent_read_the_childs_settings() => Assert.True(_result.IsValid);

    [Fact] void should_let_an_administrator_read_them_too() => Assert.True(_administrator.IsValid);
}
#endif
