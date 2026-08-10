namespace Varde.Household.Bootstrap;

/// <summary>
/// The one door the household bootstrap is let in through.
/// </summary>
/// <remarks>
/// Registered unconditionally, in every environment, and that is the difference between this and
/// <c>Development/DevelopmentSeeding</c>. The development seeder writes a whole fictional family and
/// must be structurally unreachable outside Development. This writes one member, only into a
/// household that has none, and it is the <b>only</b> way a production Varde can be entered at all —
/// so gating it on an environment name would put the fix behind the very door it exists to open.
/// <para>
/// What makes it safe is not the environment, it is the two guards it carries itself:
/// </para>
/// <list type="number">
/// <item><description>
/// It does nothing unless a deployment asked for it. Neither configuration key set means the service
/// returns before it touches Chronicle — which is every boot after the deployer removes the two
/// lines, and every Development boot, since <c>appsettings.Development.json</c> sets neither.
/// </description></item>
/// <item><description>
/// It does nothing unless the household is empty. A store with real members in it is untouchable by
/// construction, so re-running a deploy against the household's own ledger adds nobody.
/// </description></item>
/// </list>
/// <para>
/// <b>Nothing here disables the authorization fallback policy or opens a route.</b> The one
/// documented way into a Varde before this existed was to boot the production stack once with
/// <c>ASPNETCORE_ENVIRONMENT=Development</c>, which ran the whole household unauthenticated for an
/// evening and seeded three fictional people into the real ledger permanently. If a future change
/// here starts needing an HTTP endpoint or an environment override, it has stopped being this
/// feature.
/// </para>
/// </remarks>
public static class HouseholdBootstrapping
{
    /// <summary>
    /// Registers the household bootstrap.
    /// </summary>
    /// <param name="builder">The application builder to register with.</param>
    /// <returns>The builder, for chaining.</returns>
    public static WebApplicationBuilder AddHouseholdBootstrapping(this WebApplicationBuilder builder)
    {
        builder.Services.AddHostedService<Bootstrap>();

        return builder;
    }
}
