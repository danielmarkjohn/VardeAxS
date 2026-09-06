#if DEBUG
namespace Varde.Identity.when_validating_a_cookie;

public class and_the_member_stepped_back : given.a_member_cookie
{
    void Establish() => GivenMember(MemberRole.Administrator, isHere: false);

    async Task Because() => await IdentityEndpoints.ValidatePrincipal(Context);

    // pi-lens-ignore: lsp:CS0246
    // pi-lens-ignore: lsp:CS0103
    [Fact] void should_reject_the_principal() => Assert.Null(Context.Principal);
}
#endif
