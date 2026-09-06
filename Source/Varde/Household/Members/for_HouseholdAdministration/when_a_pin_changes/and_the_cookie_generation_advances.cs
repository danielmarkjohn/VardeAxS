#if DEBUG
namespace Varde.Household.Members.for_HouseholdAdministration.when_a_pin_changes;

// pi-lens-ignore: lsp:CS0246
public class and_the_cookie_generation_advances : given.a_canonical_household
{
    readonly MemberId _emily = MemberId.New();
    Result<int, ValidationResult> _result = null!;

    void Establish() => GivenHistory(
        At(40, new HouseholdAdministrationInitialized(
        [
            new AdministrationMember(
                _emily,
                MemberRole.Child,
                true,
                true,
                CredentialVersion: 5),
        ])));

    async Task Because() =>
        _result = await Administration.SettingPin(_emily, true, _emily);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_accept_the_change() => Assert.True(_result.TryGetResult(out _));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_advance_the_cookie_generation() => Assert.Equal(6, Version());

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_record_the_same_generation_canonically() => Assert.Equal(
        6,
        Assert.IsType<AdministrationMemberPinRequirementChanged>(Enrolled().Events[^1]).CredentialVersion);

    int Version()
    {
        _result.TryGetResult(out var version);
        return version;
    }
}
#endif
