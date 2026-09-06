#if DEBUG
namespace Varde.Household.Members.for_HouseholdAdministration.when_the_last_administrator_would_leave;

// pi-lens-ignore: lsp:CS0246
public class and_the_canonical_history_says_so : given.a_canonical_household
{
    readonly MemberId _mum = MemberId.New();
    readonly MemberId _dad = MemberId.New();
    ValidationResult? _failure;

    void Establish() => GivenHistory(
        At(
            42,
            new HouseholdAdministrationInitialized(
            [
                new AdministrationMember(_mum, MemberRole.Administrator, true, true),
                new AdministrationMember(_dad, MemberRole.Administrator, true, true),
            ])),
        At(43, new AdministrationMemberRoleChanged(_mum, MemberRole.Parent)));

    async Task Because() => _failure = await Administration.SteppingBack(_dad);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_change() => Assert.NotNull(_failure);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_use_the_households_last_administrator_message() => Assert.Equal(ExpectedMessage(), _failure!.Message);

    // pi-lens-ignore: lsp:CS0103
    static string ExpectedMessage() => HouseholdMessages.StepBack_LastAdministratorMustStay;

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_enroll_nothing() => Assert.Empty(Transaction.ReceivedCalls());
}
#endif
