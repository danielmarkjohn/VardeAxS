using Varde.Identity;

namespace Varde.Development;

/// <summary>
/// The one door the development seeder can be let in through.
/// </summary>
/// <remarks>
/// The seeder writes a family, a fortnight of chore history and a payout ledger into whatever event
/// store it is pointed at. That is exactly what a developer wants on a first run and exactly what
/// nobody wants in production, so "dev-only" has to be a property of the wiring rather than a note
/// in a comment.
/// <para>
/// It is made structural here in three ways, each of which is sufficient on its own:
/// </para>
/// <list type="number">
/// <item><description>
/// The environment gate lives in this method rather than at the call site. <c>Program.cs</c> calls it
/// unconditionally; a composition root cannot forget the environment check, because there is no
/// check there to forget. Outside Development this registers nothing at all — no hosted service, no
/// seeding clock — so there is no seeder in the container to start.
/// </description></item>
/// <item><description>
/// <see cref="HouseholdSeeder"/> re-asserts the environment before it does anything, so even a future
/// registration that bypassed this method would find itself in a service that does nothing.
/// </description></item>
/// <item><description>
/// The seeder does nothing when the household already has a member, so the only event store it can
/// ever write to is an empty one. Re-running is safe, and a store with real data in it is untouchable
/// by construction.
/// </description></item>
/// </list>
/// </remarks>
public static class DevelopmentSeeding
{
    /// <summary>
    /// Registers the development household seeder, and nothing whatsoever outside Development.
    /// </summary>
    /// <param name="builder">The application builder to register with.</param>
    /// <returns>The builder, for chaining.</returns>
    public static WebApplicationBuilder AddDevelopmentSeeding(this WebApplicationBuilder builder)
    {
        if (!builder.Environment.IsDevelopment())
        {
            return builder;
        }

        // Swaps the household clock for one the seeder can pin to a past day, so a back-dated
        // history is produced by the domain rather than written around it — see SeedingClock. The
        // registration comes after Program.cs has registered the real clock, so this one wins; the
        // real clock is still what it delegates to whenever nothing is pinned, which is every request
        // the app will ever serve.
        builder.Services.AddSingleton<IHouseholdClock>(services =>
            new SeedingClock(ActivatorUtilities.CreateInstance<HouseholdClock>(services)));

        builder.Services.AddHostedService<HouseholdSeeder>();

        return builder;
    }
}
