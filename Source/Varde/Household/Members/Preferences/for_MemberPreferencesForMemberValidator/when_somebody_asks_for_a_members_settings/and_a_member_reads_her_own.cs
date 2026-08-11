#if DEBUG
namespace Varde.Household.Members.Preferences.for_MemberPreferencesForMemberValidator.when_somebody_asks_for_a_members_settings;

// The path every screen in the app actually walks. Both callers in the frontend pass the signed-in
// member's own id — App.tsx mounts MemberPresentationProvider with it, and ProfilePage hands the
// same id to MemberPreferencesCard — so if this spec were ever to go red the whole app would lose
// its motion, celebration and palette settings on every screen at once.
public class and_a_member_reads_her_own : Specification
{
    readonly MemberId _emily = MemberId.New();
    FluentValidation.Results.ValidationResult _result = null!;

    void Because() => _result = new MemberPreferencesForMemberValidator(
        new FakeMemberSession(_emily, MemberRole.Child))
        .Validate(new MemberPreferencesForMemberParameters(_emily));

    [Fact] void should_let_her_have_them() => Assert.True(_result.IsValid);

    [Fact] void should_say_nothing_about_them_belonging_to_anybody_else() =>
        Assert.Empty(_result.Errors);
}
#endif
