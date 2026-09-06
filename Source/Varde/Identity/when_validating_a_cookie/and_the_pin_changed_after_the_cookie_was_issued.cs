#if DEBUG
using Microsoft.AspNetCore.Authentication;

namespace Varde.Identity.when_validating_a_cookie;

// pi-lens-ignore: lsp:CS0246
public class and_the_pin_changed_after_the_cookie_was_issued : given.a_member_cookie
{
    void Establish()
    {
        GivenProjectedMember(MemberRole.Parent);
        GivenCanonicalMember(
            MemberRole.Parent,
            requiresPin: true,
            credentialVersion: 2);
        GivenCookie(
            MemberRole.Parent,
            credentialVersion: 1,
            pinProven: true);
    }

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_reject_the_old_credential_generation() => Assert.Null(Context.Principal);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_delete_the_cookie() => Assert.Contains(
        Authentication.ReceivedCalls(),
        call => call.GetMethodInfo().Name == nameof(IAuthenticationService.SignOutAsync));
}
#endif
