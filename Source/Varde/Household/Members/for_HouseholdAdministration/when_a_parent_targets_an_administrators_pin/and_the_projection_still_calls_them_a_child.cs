#if DEBUG
namespace Varde.Household.Members.for_HouseholdAdministration.when_a_parent_targets_an_administrators_pin;

// pi-lens-ignore: lsp:CS0246
public class and_the_projection_still_calls_them_a_child : given.a_canonical_household
{
    readonly MemberId _parent = MemberId.New();
    readonly MemberId _administrator = MemberId.New();
    Result<int, ValidationResult> _result = null!;

    void Establish() => GivenHistory(
        At(40, new HouseholdAdministrationInitialized(
        [
            new AdministrationMember(_parent, MemberRole.Parent, true, true),
            new AdministrationMember(_administrator, MemberRole.Administrator, true, true),
        ])));

    async Task Because() =>
        _result = await Administration.SettingPin(_administrator, true, _parent);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_parent() => Assert.Equal(ExpectedMessage(), Error().Message);

    // pi-lens-ignore: lsp:CS0103
    static string ExpectedMessage() => HouseholdMessages.SetPin_MustBeOwnCode;

    ValidationResult Error()
    {
        _result.TryGetError(out var error);
        return error;
    }
}
#endif
