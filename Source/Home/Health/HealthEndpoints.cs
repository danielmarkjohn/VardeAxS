using Cratis.Chronicle;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Home.Health;

/// <summary>
/// The two questions an orchestrator asks a running HomeApp: is the process alive, and is it in a
/// state where traffic should reach it.
/// </summary>
/// <remarks>
/// Plain endpoints rather than <c>Microsoft.Extensions.Diagnostics.HealthChecks</c>, for the same
/// reason <see cref="Identity.IdentityEndpoints"/> is not an Arc command: the health-check package
/// exists to aggregate many checks and render a JSON report, and this app deliberately renders no
/// report at all. What is left of it once the body is gone is two route registrations.
/// <para>
/// <b>Neither endpoint ever writes a body.</b> A readiness probe is reachable by anything that can
/// reach the app — on a household LAN that is the household, and in a cluster it is every pod in the
/// namespace — so "MongoDB refused the connection at mongodb://10.0.3.4:27017" is a sentence that
/// must go to the log and nowhere else. The status code is the whole answer on the wire; the reason
/// lives where an operator, and only an operator, can read it.
/// </para>
/// </remarks>
public static class HealthEndpoints
{
    /// <summary>The route prefix both probes are served under.</summary>
    public const string RoutePrefix = "/health";

    /// <summary>The logger category both probes write under.</summary>
    public const string LoggerCategory = "Home.Health";

    /// <summary>
    /// How long a single dependency probe may take before it counts as failed.
    /// </summary>
    /// <remarks>
    /// A readiness probe that can hang is worse than one that answers wrongly: the orchestrator's own
    /// probe timeout fires instead, which reads as "no answer" rather than "not ready", and a pod
    /// that never answers is a pod nothing retries into service. Two seconds is comfortably longer
    /// than a healthy round trip to either dependency and comfortably shorter than any sane probe
    /// timeout upstream.
    /// </remarks>
    public static readonly TimeSpan ProbeTimeout = TimeSpan.FromSeconds(2);

    /// <summary>
    /// Maps the liveness and readiness probes onto the application.
    /// </summary>
    /// <param name="app">The application to map onto.</param>
    /// <returns>The application, for chaining.</returns>
    public static WebApplication MapHealthEndpoints(this WebApplication app)
    {
        // Anonymous, because a probe carries no cookie and never will — and excluded from the API
        // description, because these are not part of the app's surface. They exist for whatever is
        // supervising the process, and putting them in the generated client would invite the
        // frontend to poll them.
        var group = app.MapGroup(RoutePrefix)
            .AllowAnonymous()
            .ExcludeFromDescription();

        group.MapGet("/live", Live);
        group.MapGet("/ready", Ready);

        return app;
    }

    /// <summary>
    /// Answers the liveness probe.
    /// </summary>
    /// <returns>Always 204.</returns>
    /// <remarks>
    /// It checks nothing, and that is the design. Liveness answers exactly one question — "should
    /// this process be killed and restarted" — and the only honest way to ask it is whether the
    /// process can still accept a socket, route a request and run a delegate. Reaching this line
    /// <i>is</i> the signal.
    /// <para>
    /// Checking a dependency here would be actively harmful: a Chronicle outage would fail every
    /// pod's liveness probe at once and the orchestrator would restart the entire deployment in a
    /// loop, turning a recoverable outage of one dependency into an unrecoverable one of everything.
    /// That is what <c>/health/ready</c> is for — it takes a pod out of rotation without killing it.
    /// </para>
    /// </remarks>
    static IResult Live() => Results.NoContent();

    /// <summary>
    /// Answers the readiness probe.
    /// </summary>
    /// <param name="context">The current request, used for its service scope and cancellation.</param>
    /// <param name="loggerFactory">Creates the logger the reasons are written to.</param>
    /// <returns>204 when every dependency answered, 503 when any did not.</returns>
    /// <remarks>
    /// Both dependencies are probed on every call even when the first one fails, so a single line in
    /// the log names the state of everything rather than the state of whatever happened to be
    /// checked first. An operator reading "chronicle down, mongodb up" knows where to look; an
    /// operator reading "chronicle down" has to fix it before learning whether Mongo was also gone.
    /// <para>
    /// <b>Projection convergence is deliberately not checked.</b> A replay, a cold start or a rewind
    /// leaves observers legitimately behind by an amount with no upper bound, so a pod gated on
    /// catching up is a pod that never returns to service — and the read models are eventually
    /// consistent by design, which means "behind" is a normal state and not an unhealthy one.
    /// </para>
    /// </remarks>
    static async Task<IResult> Ready(HttpContext context, ILoggerFactory loggerFactory)
    {
        var logger = loggerFactory.CreateLogger(LoggerCategory);
        var services = context.RequestServices;
        var cancellationToken = context.RequestAborted;

        var chronicle = await Probe("chronicle", logger, token => ProbeChronicle(services, token), cancellationToken);
        var mongo = await Probe("mongodb", logger, token => ProbeMongo(services, token), cancellationToken);

        if (chronicle && mongo)
        {
            HealthLogMessages.Ready(logger);
            return Results.NoContent();
        }

        HealthLogMessages.NotReady(logger, State(chronicle), State(mongo));
        return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
    }

    /// <summary>
    /// Runs one dependency probe under the deadline, turning any failure into a logged false.
    /// </summary>
    /// <param name="dependency">What is being probed, for the log.</param>
    /// <param name="logger">Where the reason goes.</param>
    /// <param name="probe">The probe to run.</param>
    /// <param name="cancellationToken">Cancels when the caller gives up on the request.</param>
    /// <returns>True when the dependency answered within the deadline.</returns>
    /// <remarks>
    /// The probe runs on the thread pool and is awaited with a wall-clock deadline rather than only
    /// a cancellation token, because resolving a dependency can block its calling thread before the
    /// first cancellable call is reached — a Mongo driver waiting on server selection, or a Chronicle
    /// client waiting on a connect. A token cannot interrupt that; a deadline on the await can at
    /// least stop it holding the request. The abandoned work finishes on its own thread and is
    /// discarded, which is the price of bounding an unbounded call and is paid only when something
    /// is already wrong.
    /// </remarks>
    static async Task<bool> Probe(
        string dependency,
        ILogger logger,
        Func<CancellationToken, Task> probe,
        CancellationToken cancellationToken)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(ProbeTimeout);

        try
        {
            await Task.Run(() => probe(deadline.Token), deadline.Token)
                .WaitAsync(ProbeTimeout, cancellationToken);
            return true;
        }
        catch (Exception exception)
        {
            // Broad on purpose. Every way a dependency can be unreachable — a refused socket, a
            // timeout, a resolution failure inside the container — means the same thing to a
            // readiness probe, and a probe that lets an unanticipated exception escape answers 500
            // with a stack trace in the body, which is precisely the disclosure this endpoint exists
            // to avoid.
            HealthLogMessages.DependencyUnreachable(logger, dependency, exception);
            return false;
        }
    }

    /// <summary>
    /// Asks whether the Chronicle client currently holds a connection to the kernel.
    /// </summary>
    /// <param name="services">The request's services.</param>
    /// <param name="cancellationToken">Cancels the probe.</param>
    /// <returns>A completed task when connected.</returns>
    /// <exception cref="ChronicleIsNotConnected">Thrown when the client holds no connection.</exception>
    /// <remarks>
    /// The client keeps its own connection state, maintained by the connection's keep-alive, so this
    /// reads a fact the client already knows rather than issuing a call of its own — which is what
    /// keeps the probe cheap enough to run on every poll. Resolving the event store is the part that
    /// can block, and that is what the deadline in <see cref="Probe"/> is bounding.
    /// </remarks>
    static Task ProbeChronicle(IServiceProvider services, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var eventStore = services.GetRequiredService<IEventStore>();
        return eventStore.Connection.Lifecycle.IsConnected
            ? Task.CompletedTask
            : throw new ChronicleIsNotConnected();
    }

    /// <summary>
    /// Pings the MongoDB the read models are served from.
    /// </summary>
    /// <param name="services">The request's services.</param>
    /// <param name="cancellationToken">Cancels the probe.</param>
    /// <returns>Awaitable task.</returns>
    /// <remarks>
    /// A real round trip rather than a look at driver state: the driver reports a server as reachable
    /// from its own topology cache, which stays optimistic for a while after the server has gone. The
    /// <c>ping</c> command is the cheapest thing that actually leaves the process.
    /// </remarks>
    static async Task ProbeMongo(IServiceProvider services, CancellationToken cancellationToken)
    {
        var database = services.GetRequiredService<IMongoDatabase>();
        await database.RunCommandAsync<BsonDocument>(
            new BsonDocument("ping", 1),
            cancellationToken: cancellationToken);
    }

    /// <summary>
    /// Renders a probe outcome for the log.
    /// </summary>
    /// <param name="healthy">Whether the dependency answered.</param>
    /// <returns>The word to log.</returns>
    static string State(bool healthy) => healthy ? "up" : "down";
}

/// <summary>
/// The exception that is thrown when the Chronicle client is not currently connected to the kernel.
/// </summary>
/// <remarks>
/// A type rather than a message, so the readiness log distinguishes "the client is up but has no
/// connection" from "the client could not even be resolved" — two very different mornings.
/// </remarks>
public class ChronicleIsNotConnected : Exception
{
    /// <summary>
    /// Initializes a new instance of the <see cref="ChronicleIsNotConnected"/> class.
    /// </summary>
    public ChronicleIsNotConnected()
        : base("The Chronicle client holds no connection to the kernel")
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="ChronicleIsNotConnected"/> class.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public ChronicleIsNotConnected(string message)
        : base(message)
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="ChronicleIsNotConnected"/> class.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    /// <param name="innerException">The exception that caused this one.</param>
    public ChronicleIsNotConnected(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}

/// <summary>
/// What the readiness probe writes to the log, which is the only place it says anything at all.
/// </summary>
/// <remarks>
/// Source-generated rather than hand-rolled <c>logger.LogWarning(...)</c> calls: a readiness endpoint
/// is polled every couple of seconds for the life of the deployment, so the allocation and the
/// message-template parse on every call are worth removing once, here.
/// </remarks>
public static partial class HealthLogMessages
{
    /// <summary>
    /// Records that every dependency answered.
    /// </summary>
    /// <param name="logger">The logger to write to.</param>
    [LoggerMessage(
        LogLevel.Debug,
        "Readiness probe passed - every dependency answered")]
    public static partial void Ready(ILogger logger);

    /// <summary>
    /// Records the state of every dependency when at least one did not answer.
    /// </summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="chronicle">The state of the Chronicle connection.</param>
    /// <param name="mongoDB">The state of MongoDB.</param>
    [LoggerMessage(
        LogLevel.Warning,
        "Readiness probe failed - chronicle {Chronicle}, mongodb {MongoDB}")]
    public static partial void NotReady(ILogger logger, string chronicle, string mongoDB);

    /// <summary>
    /// Records why one dependency did not answer.
    /// </summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="dependency">The dependency that did not answer.</param>
    /// <param name="exception">Why it did not.</param>
    [LoggerMessage(
        LogLevel.Warning,
        "Readiness probe could not reach {Dependency}")]
    public static partial void DependencyUnreachable(ILogger logger, string dependency, Exception exception);
}
