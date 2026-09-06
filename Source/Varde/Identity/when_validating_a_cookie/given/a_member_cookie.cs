#if DEBUG
using System.Security.Claims;
using Grpc.Core;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

// pi-lens-ignore: lsp:CS0246
using NSubstitute.ExceptionExtensions;
using Varde.Household.Members;
using Varde.Household.Members.Listing;
using Claim = System.Security.Claims.Claim;

namespace Varde.Identity.when_validating_a_cookie.given;

// pi-lens-ignore: lsp:CS0246
public abstract class a_member_cookie : Specification
{
    protected MemberId Member;
    protected IReadModels ReadModels;
    protected IHouseholdAdministration Administration;
    protected IAuthenticationService Authentication;
    protected CookieValidatePrincipalContext Context;

    void Establish()
    {
        Member = MemberId.New();

        // pi-lens-ignore: lsp:CS0103
        ReadModels = Substitute.For<IReadModels>();

        // pi-lens-ignore: lsp:CS0103
        Administration = Substitute.For<IHouseholdAdministration>();

        // pi-lens-ignore: lsp:CS0103
        Authentication = Substitute.For<IAuthenticationService>();

        Administration

            // pi-lens-ignore: lsp:CS0103
            .Current(Arg.Any<MemberId>())
            .Returns(new AdministrationMember(Member, MemberRole.Administrator, true, true));

        var principal = Principal(
            MemberRole.Administrator,
            credentialVersion: 1,
            pinProven: true);
        var services = new ServiceCollection();
        services.AddSingleton(ReadModels);
        services.AddSingleton(Administration);
        services.AddSingleton(Authentication);
        var httpContext = new DefaultHttpContext { RequestServices = services.BuildServiceProvider() };
        var scheme = new AuthenticationScheme(
            CookieAuthenticationDefaults.AuthenticationScheme,
            null,
            typeof(CookieAuthenticationHandler));
        var ticket = new AuthenticationTicket(
            principal,
            new AuthenticationProperties(),
            CookieAuthenticationDefaults.AuthenticationScheme);
        Context = new CookieValidatePrincipalContext(
            httpContext,
            scheme,
            new CookieAuthenticationOptions(),
            ticket);
    }

    protected void GivenMember(MemberRole role, bool isHere = true)
    {
        GivenProjectedMember(role, isHere);
        GivenCanonicalMember(role, isHere);
    }

    protected void GivenProjectedMember(MemberRole role, bool isHere = true) =>
        ReadModels

            // pi-lens-ignore: lsp:CS0103
            .GetInstanceById<Member>(Arg.Any<ReadModelKey>(), Arg.Any<ReadModelSessionId>())
            .Returns(new Member(Member, "Pappa", "bear", role, true, isHere));

    protected void GivenCanonicalMember(
        MemberRole role,
        bool isHere = true,
        bool requiresPin = true,
        int credentialVersion = 1) =>
        Administration

            // pi-lens-ignore: lsp:CS0103
            .Current(Arg.Any<MemberId>())
            .Returns(new AdministrationMember(
                Member,
                role,
                isHere,
                requiresPin,
                credentialVersion));

    protected void GivenChronicleCannotAnswer() =>
        Administration

            // pi-lens-ignore: lsp:CS0103
            .Current(Arg.Any<MemberId>())
            .Throws(new RpcException(new Status(StatusCode.Cancelled, "gRPC call disposed.")));

    protected void GivenCookie(
        MemberRole role,
        int credentialVersion = 1,
        bool pinProven = true) =>
        Context.Principal = Principal(role, credentialVersion, pinProven);

    ClaimsPrincipal Principal(
        MemberRole role,
        int credentialVersion,
        bool pinProven) =>
        new(
            new ClaimsIdentity(
                [
                    new Claim(MemberClaims.MemberId, Member.Value.ToString()),
                    new Claim(ClaimTypes.NameIdentifier, Member.Value.ToString()),
                    new Claim(ClaimTypes.Name, "Pappa"),
                    new Claim(ClaimTypes.Role, role.ToString()),
                    new Claim(MemberClaims.CredentialVersion, credentialVersion.ToString()),
                    new Claim(MemberClaims.PinProven, pinProven.ToString()),
                ],
                CookieAuthenticationDefaults.AuthenticationScheme));
}
#endif
