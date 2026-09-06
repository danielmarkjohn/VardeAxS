#if DEBUG
using System.Security.Claims;
using Cratis.Arc.Http;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.Extensions.DependencyInjection;
using Varde.Household;
using Varde.Identity;
using Varde.Progression.Standing;

namespace Varde.given;

/// <summary>
/// Spec helpers for putting a signed-in member behind a command.
/// </summary>
public static class CommandScenarioExtensions
{
    /// <summary>
    /// Runs the command as a member holding the given role.
    /// </summary>
    /// <typeparam name="TCommand">The command being specified.</typeparam>
    /// <param name="scenario">The scenario to configure.</param>
    /// <param name="role">The role to act with.</param>
    /// <returns>The scenario, for chaining.</returns>
    /// <remarks>
    /// Required by <b>every</b> spec that executes or validates a command carrying <c>[Roles]</c> —
    /// including rejection specs. Validation runs behind the authorization filter, so a spec that
    /// omits this is denied before its rule is ever reached: an unauthorized result carries no
    /// validation errors, so the rejection assertion fails for the wrong reason while
    /// <c>ShouldNotBeSuccessful</c> still passes. That combination reads as a working spec.
    /// <para>
    /// Arc does not read a bare <see cref="ClaimsPrincipal"/> out of the container. Its authorization
    /// filter goes through <c>ICurrentPrincipalAccessor</c>, which reads
    /// <c>IHttpRequestContextAccessor.Current.User</c> — so the principal has to be handed over on a
    /// request context, exactly as the ASP.NET middleware does in production. Registering only the
    /// principal leaves every command denied, which surfaces as a happy path that appends nothing and
    /// a rejection spec whose validation-error assertion fails while its not-successful assertion
    /// passes.
    /// </para>
    /// </remarks>
    public static CommandScenario<TCommand> AsRole<TCommand>(
        this CommandScenario<TCommand> scenario,
        MemberRole role)
    {
        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.Role, role.ToString())],
            CookieAuthenticationDefaults.AuthenticationScheme);
        var principal = new ClaimsPrincipal(identity);

        var requestContext = Substitute.For<IHttpRequestContext>();
        requestContext.User.Returns(principal);

        var accessor = Substitute.For<IHttpRequestContextAccessor>();
        accessor.Current.Returns(requestContext);

        scenario.Services.AddSingleton(principal);
        scenario.Services.AddSingleton(accessor);
        return scenario;
    }

    /// <summary>
    /// Runs the command as a specific signed-in member.
    /// </summary>
    /// <typeparam name="TCommand">The command being specified.</typeparam>
    /// <param name="scenario">The scenario to configure.</param>
    /// <param name="memberId">The member acting.</param>
    /// <param name="role">The role they hold.</param>
    /// <returns>The scenario, for chaining.</returns>
    public static CommandScenario<TCommand> AsMember<TCommand>(
        this CommandScenario<TCommand> scenario,
        MemberId memberId,
        MemberRole role)
    {
        scenario.AsRole(role);
        scenario.Services.AddSingleton<IMemberSession>(new FakeMemberSession(memberId, role));
        return scenario;
    }

    /// <summary>
    /// Projects a member's standing from events and pins that result into a command scenario.
    /// </summary>
    /// <typeparam name="TCommand">The command being specified.</typeparam>
    /// <param name="scenario">The scenario to configure.</param>
    /// <param name="memberId">The member whose standing the events describe.</param>
    /// <param name="events">The facts from which to build the standing.</param>
    /// <returns>Awaitable task.</returns>
    /// <remarks>
    /// Keeps money-affecting command specs event-driven. The command adapter currently constructs
    /// an uninitialized <see cref="MemberStanding"/> before projecting seeded events; its normalized
    /// concept getters then reach Chronicle's numeric add mapper as concept objects and
    /// <c>Convert.ChangeType</c> throws. A direct <see cref="ReadModelScenario{TReadModel}"/> starts
    /// from the read-model schema instead, which is the same projection path the dedicated standing
    /// specs and the kernel use. The raw events are still seeded so every other read model observes
    /// the same history; the correctly projected standing wins only for its own type.
    /// </remarks>
    public static async Task WithStandingFromEvents<TCommand>(
        this CommandScenario<TCommand> scenario,
        MemberId memberId,
        params object[] events)
    {
        var standingScenario = new ReadModelScenario<MemberStanding>();
        await standingScenario.Given.ForEventSource(memberId).Events(events);
        var standing = standingScenario.Instance ??
            throw new InvalidOperationException("The member events did not materialize a standing.");

        scenario.Given.ForEventSource(memberId).Events(events);
        scenario.Given.ForEventSource(memberId).ReadModel(standing);
    }

    /// <summary>
    /// Pins the household's idea of today, so a spec never depends on when it runs.
    /// </summary>
    /// <typeparam name="TCommand">The command being specified.</typeparam>
    /// <param name="scenario">The scenario to configure.</param>
    /// <param name="today">The date to pin.</param>
    /// <returns>The scenario, for chaining.</returns>
    public static CommandScenario<TCommand> WithToday<TCommand>(
        this CommandScenario<TCommand> scenario,
        DateOnly today)
    {
        scenario.Services.AddSingleton<IHouseholdClock>(new FakeHouseholdClock(today));
        return scenario;
    }
}
#endif
