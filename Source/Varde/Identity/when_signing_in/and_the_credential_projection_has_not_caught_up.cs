#if DEBUG
using Varde.Household.Members;

namespace Varde.Identity.when_signing_in;

// pi-lens-ignore: lsp:CS0246
public class and_the_credential_projection_has_not_caught_up : given.a_household_at_the_picker
{
    void Establish()
    {
        GivenMember(
            MemberRole.Parent,
            "hashed:4321",
            requiresPin: true,
            credentialVersion: 1);
        Administration
            .Current(Arg.Any<MemberId>())
            .Returns(new AdministrationMember(
                Member,
                MemberRole.Parent,
                true,
                true,
                CredentialVersion: 2));
    }

    async Task Because() => Result = await SignIn("4321");

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_answer_that_authority_is_temporarily_unavailable() =>
        Assert.Equal(StatusCodes.Status503ServiceUnavailable, StatusOf(Result));

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_not_count_the_old_projection_as_a_wrong_guess() =>
        Assert.Equal(0, FailedAttempts());

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_mint_no_cookie() => Assert.Empty(Authentication.ReceivedCalls());
}
#endif
