#if DEBUG
namespace Varde.Notifications.Preferences.for_MemberNotificationPreferencesForMemberValidator.when_somebody_asks_for_a_members_settings;

// Turning a young child's notifications down after watching them arrive at bedtime is a legitimate
// thing for a parent to do, and SetValidator next door already admits exactly this shape on the write
// side. A read rule stricter than the write rule would let a parent change a setting they were not
// allowed to look at.
public class and_a_parent_reads_a_childs : Specification
{
    readonly MemberId _emily = MemberId.New();
    readonly MemberId _mamma = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;
    FluentValidation.Results.ValidationResult _administrator = null!;
    FluentValidation.Results.ValidationResult _herOwn = null!;

    void Because()
    {
        _result = new MemberNotificationPreferencesForMemberValidator(
            new FakeMemberSession(_mamma, MemberRole.Parent))
            .Validate(new MemberNotificationPreferencesForMemberParameters(_emily));

        // Authority, not age: an Administrator is a parent for every rule in this app, and IsParent is
        // what says so.
        _administrator = new MemberNotificationPreferencesForMemberValidator(
            new FakeMemberSession(_mamma, MemberRole.Administrator))
            .Validate(new MemberNotificationPreferencesForMemberParameters(_emily));

        // The path the settings screen is for. A guard that refused everybody would pass every refusal
        // spec beside it.
        _herOwn = new MemberNotificationPreferencesForMemberValidator(
            new FakeMemberSession(_emily, MemberRole.Child))
            .Validate(new MemberNotificationPreferencesForMemberParameters(_emily));
    }

    [Fact] void should_let_a_parent_read_the_childs_settings() => Assert.True(_result.IsValid);

    [Fact] void should_let_an_administrator_read_them_too() => Assert.True(_administrator.IsValid);

    [Fact] void should_let_the_member_read_her_own() => Assert.True(_herOwn.IsValid);
}
#endif
