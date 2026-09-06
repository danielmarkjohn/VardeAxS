#if DEBUG
namespace Varde.Household.Members.for_HouseholdAdministration.when_a_role_changes_before_the_pin_is_cleared;

// pi-lens-ignore: lsp:CS0246
public class and_the_canonical_pin_change_follows : given.a_canonical_household
{
    readonly MemberId _emily = MemberId.New();
    Result<int, ValidationResult> _result = null!;

    void Establish() => GivenHistory(
        At(40, new HouseholdAdministrationInitialized(
        [
            new AdministrationMember(_emily, MemberRole.Child, true, true),
        ])),
        At(41, new AdministrationMemberRoleChanged(_emily, MemberRole.Parent)));

    async Task Because() =>
        _result = await Administration.SettingPin(_emily, false, _emily);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_clear() => Assert.Equal(ExpectedMessage(), Error().Message);

    // pi-lens-ignore: lsp:CS0103
    static string ExpectedMessage() => HouseholdMessages.SetPin_ParentMustHaveAPin;

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_enroll_nothing() => Assert.Empty(Transaction.ReceivedCalls());

    ValidationResult Error()
    {
        _result.TryGetError(out var error);
        return error;
    }
}
#endif
