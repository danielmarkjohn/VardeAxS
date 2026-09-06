#if DEBUG
namespace Varde.Household.Members.for_HouseholdAdministration.when_an_administrator_changes_role;

// pi-lens-ignore: lsp:CS0246
public class and_another_administrator_is_still_here : given.a_canonical_household
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    ValidationResult? _failure;

    void Establish() => GivenHistory(At(
        42,
        new HouseholdAdministrationInitialized(
        [
            new AdministrationMember(_mum, MemberRole.Administrator, true, true),
            new AdministrationMember(_dad, MemberRole.Administrator, true, true),
        ])));

    async Task Because() => _failure = await Administration.ChangingRole(_mum, MemberRole.Parent);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_accept_the_change() => Assert.Null(_failure);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_enroll_the_canonical_role_change() => Assert.Equal(
        (_mum, MemberRole.Parent),
        (Change().MemberId, Change().Role));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_carry_the_exact_revision_the_decision_read() => Assert.Equal(new EventSequenceNumber(42), Enrolled().ConcurrencyScope.SequenceNumber);

    AdministrationMemberRoleChanged Change() =>
        (AdministrationMemberRoleChanged)Enrolled().Events.Single();
}
#endif
