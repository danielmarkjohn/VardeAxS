#if DEBUG
namespace Varde.Household.Members.for_HouseholdAdministration.when_a_pin_is_cleared_before_promotion;

// pi-lens-ignore: lsp:CS0246
public class and_the_canonical_role_change_follows : given.a_canonical_household
{
    readonly MemberId _emily = MemberId.New();
    ValidationResult? _failure;

    void Establish() => GivenHistory(
        At(40, new HouseholdAdministrationInitialized(
        [
            new AdministrationMember(_emily, MemberRole.Child, true, true),
        ])),
        At(41, new AdministrationMemberPinRequirementChanged(_emily, false)));

    async Task Because() => _failure = await Administration.ChangingRole(_emily, MemberRole.Parent);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_refuse_the_promotion() => Assert.Equal(ExpectedMessage(), _failure!.Message);

    // pi-lens-ignore: lsp:CS0103
    static string ExpectedMessage() => HouseholdMessages.SetRole_ParentMustHaveAPin;

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_enroll_nothing() => Assert.Empty(Transaction.ReceivedCalls());
}
#endif
