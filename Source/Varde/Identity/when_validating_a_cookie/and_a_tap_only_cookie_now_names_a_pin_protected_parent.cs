#if DEBUG
using Microsoft.AspNetCore.Authentication;

namespace Varde.Identity.when_validating_a_cookie;

// pi-lens-ignore: lsp:CS0246
public class and_a_tap_only_cookie_now_names_a_pin_protected_parent : given.a_member_cookie
{
    void Establish()
    {
        GivenProjectedMember(MemberRole.Child);
        GivenCanonicalMember(
            MemberRole.Parent,
            requiresPin: true,
            credentialVersion: 2);
        GivenCookie(
            MemberRole.Child,
            credentialVersion: 2,
            pinProven: false);
    }

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103
    [Fact] void should_reject_the_low_assurance_cookie() => Assert.Null(Context.Principal);

    // pi-lens-ignore: lsp:CS0246, lsp:CS0103, lsp:CS1061
    [Fact] void should_delete_the_cookie() => Assert.Contains(
        Authentication.ReceivedCalls(),
        call => call.GetMethodInfo().Name == nameof(IAuthenticationService.SignOutAsync));
}
#endif
