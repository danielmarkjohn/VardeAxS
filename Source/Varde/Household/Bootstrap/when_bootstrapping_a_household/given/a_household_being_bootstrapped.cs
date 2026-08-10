#if DEBUG
using System.Collections.Immutable;
using Cratis.Arc.Authorization;
using Cratis.Arc.Commands;
using Cratis.Chronicle;
using Cratis.Chronicle.ReadModels;
using Cratis.Chronicle.Registrations;
using Cratis.Execution;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Varde.Household.Members.Listing;

namespace Varde.Household.Bootstrap.when_bootstrapping_a_household.given;

/// <summary>
/// A household bootstrap wired to substitutes, with the read side reporting itself healthy and the
/// household empty. Every spec below varies exactly one of those.
/// </summary>
/// <remarks>
/// The service is driven through <see cref="BackgroundService.StartAsync"/> and its
/// <see cref="BackgroundService.ExecuteTask"/> rather than by calling the work directly, so the specs
/// cover the real entry point — including the exception handling that decides whether a failing
/// bootstrap takes the home server down with it.
/// <para>
/// <b>What is substituted, and the honest limit of it.</b> The emptiness check reads
/// <c>IReadModels.GetInstances&lt;Member&gt;()</c>, and there is no in-process harness for that call
/// — <c>CommandScenario</c>'s read models delegate it straight to the inner instance, and
/// <c>ReadModelScenario</c> resolves by event source id rather than listing. So the member listing
/// here is handed over rather than projected, which means <b>these specs cannot tell you the
/// <see cref="Member"/> projection works</b>. They are not trying to: that is settled next door in
/// <c>Household/Members/Listing/for_Member/</c>, driven from real events. What is under test here is
/// the gate — what this service does with an answer once it has one, and what it does when it cannot
/// get one at all.
/// </para>
/// </remarks>
public class a_household_being_bootstrapped : Specification
{
    /// <summary>The name a deployment configured for its first administrator.</summary>
    protected const string ConfiguredName = "Mamma";

    /// <summary>The PIN a deployment configured for its first administrator.</summary>
    protected const string ConfiguredPin = "8214";

    /// <summary>The commands the bootstrap put through the pipeline, in order.</summary>
    protected readonly List<object> Executed = [];

    /// <summary>The pipeline the bootstrap runs its command through.</summary>
    protected ICommandPipeline Pipeline = null!;

    /// <summary>The read models the emptiness check is answered from.</summary>
    protected IReadModels ReadModels = null!;

    /// <summary>What the two configuration keys hold for this spec.</summary>
    protected Dictionary<string, string?> Configuration = null!;

    /// <summary>Who has already joined the household before the bootstrap runs.</summary>
    protected List<Member> Members = null!;

    /// <summary>What Chronicle reports about its declared artifacts.</summary>
    protected RegistrationOutcome Registration = null!;

    /// <summary>The roles the bootstrap established a system actor with, if it did.</summary>
    protected List<string[]> ActedAs = null!;

    /// <summary>
    /// The background work the service ran, once it has finished.
    /// </summary>
    /// <remarks>
    /// Held rather than the service itself, which is internal — and it is the more useful of the two
    /// anyway: its final status is how a spec asks whether a failing bootstrap would have taken the
    /// host down with it.
    /// </remarks>
    protected Task Work = null!;

    void Establish()
    {
        Configuration = new Dictionary<string, string?>(StringComparer.Ordinal)
        {
            [FirstAdministrator.NameKey] = ConfiguredName,
            [FirstAdministrator.PinKey] = ConfiguredPin,
        };

        Members = [];
        ActedAs = [];

        // The healthy backdrop: registration ran and the member listing is one of the artifacts that
        // built. A spec that is about the unhealthy case replaces this.
        Registration = new RegistrationOutcome(
            true,
            ImmutableList.Create(new ArtifactRegistration(typeof(Member), null)));
    }

    /// <summary>
    /// Builds the service, with everything the specs configured above in place.
    /// </summary>
    /// <remarks>
    /// Called from each spec's <c>Because</c> rather than from <c>Establish</c>, because
    /// <c>Establish</c> runs base-first and a leaf that varies the configuration has to have varied
    /// it before the container is built.
    /// </remarks>
    /// <returns>Awaitable task.</returns>
    protected async Task Run()
    {
        Pipeline = Substitute.For<ICommandPipeline>();
        Pipeline
            .Execute(Arg.Any<object>(), Arg.Any<ValidationResultSeverity?>())
            .Returns(call =>
            {
                Executed.Add(call.Arg<object>());
                return Task.FromResult(CommandResult.Success(CorrelationId.New()));
            });

        ReadModels = Substitute.For<IReadModels>();
        ReadModels.GetInstances<Member>().Returns(_ => Task.FromResult<IEnumerable<Member>>(Members));

        var eventStore = Substitute.For<IEventStore>();
        eventStore.Registration.Returns(_ => Registration);

        var systemExecution = Substitute.For<ISystemExecution>();
        systemExecution.AsSystem(Arg.Any<string[]>()).Returns(call =>
        {
            ActedAs.Add(call.Arg<string[]>());
            return Substitute.For<IDisposable>();
        });

        var services = new ServiceCollection();
        services.AddSingleton(ReadModels);
        services.AddSingleton(eventStore);

        var bootstrap = new Bootstrap(
            new ConfigurationBuilder().AddInMemoryCollection(Configuration).Build(),
            Pipeline,
            systemExecution,
            services.BuildServiceProvider().GetRequiredService<IServiceScopeFactory>(),
            Microsoft.Extensions.Logging.Abstractions.NullLogger<Bootstrap>.Instance);

        await bootstrap.StartAsync(CancellationToken.None);

        Work = bootstrap.ExecuteTask!;
        await Work;
    }

    /// <summary>
    /// The one <c>Add</c> the bootstrap put through the pipeline.
    /// </summary>
    /// <returns>The command, or null when it executed nothing.</returns>
    protected Members.Add.Add? AddedMember() => Executed.OfType<Members.Add.Add>().SingleOrDefault();
}
#endif
