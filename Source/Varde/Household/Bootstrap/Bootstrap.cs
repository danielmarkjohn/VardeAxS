using Cratis.Arc.Authorization;
using Cratis.Arc.Commands;
using Cratis.Chronicle;
using Cratis.Chronicle.ReadModels;
using Cratis.Chronicle.Registrations;
using Varde.Household.Members.Listing;
using Varde.Identity;
using AddMember = Varde.Household.Members.Add.Add;

namespace Varde.Household.Bootstrap;

/// <summary>
/// The name and PIN a brand-new household's first administrator is created with.
/// </summary>
/// <param name="Name">What the first administrator is shown as.</param>
/// <param name="Pin">The code they sign in with.</param>
/// <remarks>
/// Read from configuration rather than from a setup screen, and that is the whole security argument
/// for this feature. The rejected alternative was a trust-on-first-use page — an anonymous
/// <c>POST /api/setup</c> that works while the household is empty. It sounds friendlier and it is a
/// permanent unauthenticated write path in the codebase whose only defence is a state check, live on
/// the household network from the moment the container starts, in a house where the tablet is often
/// plugged in before anybody sits down to configure it. Configuration is already how this deployment
/// is parameterised, and nothing about the first member needs a UI it will never show again.
/// <para>
/// <b>The PIN is a credential passing through configuration in cleartext.</b> It reaches the event
/// store hashed — <c>Add.Provide</c> runs it through <c>IPinHasher</c> before anything is appended,
/// which is the part that matters — but the environment variable itself is a real secret at rest on
/// the host until the deployer deletes it, and it is in their shell history too.
/// <c>deploy/README.md</c> says so plainly and tells them to remove both lines once the household is
/// in. Do not "improve" this by defaulting the PIN or by logging it.
/// </para>
/// </remarks>
public sealed record FirstAdministrator(DisplayName Name, Pin Pin)
{
    /// <summary>The configuration key holding the first administrator's name.</summary>
    /// <remarks>
    /// Set as the environment variable <c>Household__FirstAdministrator__Name</c>. The double
    /// underscore is ASP.NET's separator for a nested key; a single underscore silently configures
    /// nothing at all.
    /// </remarks>
    public const string NameKey = "Household:FirstAdministrator:Name";

    /// <summary>The configuration key holding the first administrator's PIN.</summary>
    /// <remarks>Set as the environment variable <c>Household__FirstAdministrator__Pin</c>.</remarks>
    public const string PinKey = "Household:FirstAdministrator:Pin";

    /// <summary>
    /// The avatar the first administrator starts with.
    /// </summary>
    /// <remarks>
    /// Fixed rather than configurable, and deliberately so: the ruling allows exactly two settings,
    /// because everything past creating one administrator belongs in the app the parent is now
    /// signed into rather than in a growing installer. <c>fox</c> is the first key in the built-in
    /// catalogue (<c>Components/AvatarPicker.tsx</c>); the parent picks their own once they are in.
    /// It cannot be left unset — <c>AvatarValidator</c> requires a key, and a member with no picture
    /// is a member a child cannot find on the picker.
    /// </remarks>
    public const string Avatar = "fox";

    /// <summary>
    /// Reads the configured first administrator, if a deployment asked for one.
    /// </summary>
    /// <param name="configuration">Where the two values are read from.</param>
    /// <returns>The configured first administrator, or <see langword="null"/> when neither value is set.</returns>
    /// <remarks>
    /// Absent means absent: only when <i>both</i> keys are missing is this "no bootstrap was asked
    /// for". A deployment that set one and mistyped the other gets the record anyway, so the command
    /// pipeline refuses it and the household's own message — "a parent must have a PIN", "the name
    /// must be set" — is what reaches the log. Swallowing a half-configured deployment here would
    /// turn a typo in <c>.env</c> into silence, which is the one outcome a first boot cannot afford.
    /// </remarks>
    public static FirstAdministrator? From(IConfiguration configuration)
    {
        var name = configuration[NameKey];
        var pin = configuration[PinKey];

        return string.IsNullOrWhiteSpace(name) && string.IsNullOrWhiteSpace(pin)
            ? null
            : new FirstAdministrator(name ?? string.Empty, pin ?? string.Empty);
    }
}

/// <summary>
/// Creates the household's first administrator on a brand-new event store, so a real deployment has
/// somebody to sign in as.
/// </summary>
/// <param name="configuration">Supplies the configured first administrator.</param>
/// <param name="pipeline">Executes the one command this is made of.</param>
/// <param name="systemExecution">Establishes the principal <c>[Roles]</c> is authorized against.</param>
/// <param name="scopeFactory">Opens a scope per read of the member listing.</param>
/// <param name="logger">Where the bootstrap reports what it did.</param>
/// <remarks>
/// A brand-new event store holds no members. <c>Household/Members/Add</c> is
/// <c>[Roles(nameof(MemberRole.Administrator))]</c>, so adding the first member requires an
/// administrator who does not exist yet, and outside Development the authorization fallback policy
/// closes every other door. Without this, the first thing a real deployment does is boot into a
/// house nobody can enter.
/// <para>
/// <b>The command goes through <see cref="ICommandPipeline"/>, never straight to the event log.</b>
/// Appending <c>MemberJoinedHousehold</c> directly would be four lines shorter and would skip
/// <c>AddValidator</c>, <c>DisplayNameValidator</c>, <c>PinValidator</c>, the PIN hashing in
/// <c>Add.Provide</c> and <c>UniqueMemberNameConstraint</c> — so a mistyped <c>.env</c> could write a
/// member with an unhashed PIN, or no PIN at all on the one account that can change everybody
/// else's. The pipeline is what makes the bootstrapped administrator indistinguishable from one a
/// parent added by hand.
/// </para>
/// <para>
/// <b>What is deliberately not here:</b> no HTTP route, no anonymous surface, no setup wizard, no
/// household-name screen, no time-zone picker, no welcome flow. The house has one deployment and one
/// first run. Anything past creating one administrator belongs in the app the parent is now signed
/// into, and every one of those additions would need an unauthenticated entry point to serve it.
/// </para>
/// <para>
/// It runs as a <see cref="BackgroundService"/> rather than a startup call so a slow or absent
/// Chronicle delays the bootstrap rather than the app, and it is registered in every environment
/// because the configuration is what turns it on — see <see cref="HouseholdBootstrapping"/>.
/// </para>
/// </remarks>
sealed class Bootstrap(
    IConfiguration configuration,
    ICommandPipeline pipeline,
    ISystemExecution systemExecution,
    IServiceScopeFactory scopeFactory,
    ILogger<Bootstrap> logger) : BackgroundService
{
    /// <summary>
    /// How long to wait for Chronicle to register the declared read models before giving up.
    /// </summary>
    /// <remarks>
    /// Two minutes because this is a cold container start on a home server: Mongo has to elect
    /// itself a primary and the Chronicle kernel has to come up before the app's client can connect
    /// at all. The framework's own default of five seconds is sized for an integration test.
    /// </remarks>
    static readonly TimeSpan _registrationTimeout = TimeSpan.FromMinutes(2);

    /// <summary>How long to wait for the member listing to become readable before giving up.</summary>
    static readonly TimeSpan _readModelTimeout = TimeSpan.FromSeconds(30);

    /// <summary>How often to re-ask while waiting for the member listing.</summary>
    static readonly TimeSpan _pollInterval = TimeSpan.FromMilliseconds(150);

    /// <inheritdoc/>
    /// <remarks>
    /// Nothing is allowed to escape. A <see cref="BackgroundService"/> that throws stops the host by
    /// default, and a home server that boot-loops is harder to recover from than one that is up with
    /// an empty member picker and an error in its log — the deployer can read a log, and cannot read
    /// a container that will not stay running.
    /// </remarks>
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await CreateFirstAdministrator(stoppingToken);
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // The host is shutting down mid-bootstrap. Not a failure, and not worth a stack trace.
            //
            // The `when` clause is load-bearing rather than tidy. Chronicle signals a registration
            // timeout as a TaskCanceledException, which is an OperationCanceledException; a bare
            // catch here would file "the read side never came up" under "we were asked to stop" and
            // the deployment would fail in total silence. WaitForTheMemberListing translates that
            // one at the point where the difference is still knowable, and this guard is the second
            // line in case some future await grows the same habit.
        }
        catch (Exception exception)
        {
            BootstrapLogMessages.Failed(logger, exception);
        }
    }

    /// <summary>
    /// Decides whether there is a first administrator to create, and creates them.
    /// </summary>
    /// <param name="cancellationToken">Cancels the work when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <remarks>
    /// The configuration is read <i>first</i>, before anything touches Chronicle. That ordering is
    /// deliberate: after the deployer removes the two lines — which
    /// <c>deploy/README.md</c> tells them to do — every later boot for the life of the household
    /// takes this branch, and it must cost nothing and say nothing. It also keeps a Development boot
    /// clear of this service entirely, so the development seeder is the only thing writing there.
    /// </remarks>
    async Task CreateFirstAdministrator(CancellationToken cancellationToken)
    {
        var administrator = FirstAdministrator.From(configuration);
        if (administrator is null)
        {
            BootstrapLogMessages.NotConfigured(logger);
            return;
        }

        await WaitForTheMemberListing(cancellationToken);

        if (await HouseholdHasAMember(cancellationToken))
        {
            BootstrapLogMessages.AlreadyHasMembers(logger, FirstAdministrator.NameKey, FirstAdministrator.PinKey);
            return;
        }

        // AsSystem establishes an authenticated principal carrying the Administrator role for the
        // duration of this block, which is what [Roles(nameof(MemberRole.Administrator))] on Add is
        // evaluated against. Arc consults it ONLY when there is no HTTP request in flight, so nothing
        // established here can reach the authorization of a request arriving from the LAN — the
        // scope is invisible outside this method and gone the moment the using block closes.
        //
        // Called synchronously, from inside the block that awaits the command. The scope is
        // AsyncLocal-backed: set from a synchronous call it lands in this method's execution context
        // and flows forward through the await below, which is exactly the lifetime meant here. Moved
        // into an async helper that returns it, the value would be lost on return and the command
        // would be denied with nothing to show why.
        //
        // Only the system principal is established, and not the synthetic HttpContext the development
        // seeder also needs: Add reads no IMemberSession. It names no member in its payload, so there
        // is no ownership rule to check, so there is nothing for a session to answer. Adding one here
        // would put a fake request on IHttpContextAccessor in a production process for no reason.
        using (systemExecution.AsSystem(nameof(MemberRole.Administrator)))
        {
            var command = new AddMember(
                administrator.Name,
                FirstAdministrator.Avatar,
                MemberRole.Administrator,
                administrator.Pin);

            var result = await pipeline.Execute(command, cancellationToken);
            if (!result.IsSuccess)
            {
                BootstrapLogMessages.Refused(logger, Reason(result), FirstAdministrator.NameKey, FirstAdministrator.PinKey);
                return;
            }
        }

        BootstrapLogMessages.Created(
            logger,
            administrator.Name.Value,
            FirstAdministrator.NameKey,
            FirstAdministrator.PinKey);
    }

    /// <summary>
    /// Waits until Chronicle has registered the member listing, and refuses to carry on if it did
    /// not register.
    /// </summary>
    /// <param name="cancellationToken">Cancels the wait when the host shuts down.</param>
    /// <returns>Awaitable task.</returns>
    /// <exception cref="BootstrapTimedOut">Thrown when registration never runs.</exception>
    /// <exception cref="MemberListingCannotBeTrusted">Thrown when the member projection failed to register.</exception>
    /// <remarks>
    /// <b>This is the race, and it is not the obvious one.</b> The instinct is to poll
    /// <c>IEventStore.Connection.Lifecycle.IsConnected</c> — which is what
    /// <c>Development/HouseholdSeeder</c> also did before adopting this registration boundary — and
    /// Chronicle's own documentation says in as many words not to: the flag is set to <see langword="true"/> <i>before</i> the connected handlers
    /// run, and <c>RegisterAll</c> is one of those handlers. So a poll of it returns while
    /// registration is still in flight. "Connected" is necessary and not sufficient, and the window
    /// it opens is exactly the window this service runs in.
    /// <para>
    /// What that window costs here is worse than a slow start. An unregistered projection does not
    /// throw when it is read — it answers <b>empty</b>. So a bootstrap that started too early would
    /// see an empty member listing on a household that is fully populated, conclude it was a fresh
    /// deployment, and add a second administrator to a real ledger. There is no event in this tree
    /// that retires a member, so that is not a mistake anybody can undo.
    /// </para>
    /// <para>
    /// <c>IEventStore.Registration</c> is the seam that answers honestly: it only transitions once
    /// registration has completed, so <c>HasRun</c> separates "not yet" from "never". Waiting for it
    /// is not enough on its own either — a run that <i>finished badly</i> reports here too, and a
    /// read model that could not be built is isolated and logged rather than thrown, precisely so one
    /// bad artifact does not cost the whole read side. That is right for the app and wrong for this
    /// decision, so the outcome is asked specifically about <see cref="Member"/> rather than
    /// accepting "registration ran" as an answer.
    /// </para>
    /// <para>
    /// Deliberately <i>not</i> <c>outcome.IsSuccess</c>, which demands that every declared artifact
    /// registered. Some unrelated read model failing to build must not stop the household being
    /// created — it would turn an unrelated defect into a locked front door. Only the one projection
    /// this decision is read from has to be trustworthy.
    /// </para>
    /// </remarks>
    async Task WaitForTheMemberListing(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var eventStore = scope.ServiceProvider.GetRequiredService<IEventStore>();

        RegistrationOutcome registration;
        try
        {
            registration = await eventStore
                .WaitForRegistration(_registrationTimeout)
                .WaitAsync(cancellationToken);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            // WaitForRegistration signals its own timeout as a TaskCanceledException, which is an
            // OperationCanceledException and therefore indistinguishable from host shutdown by the
            // time it reaches ExecuteAsync — where it would be swallowed as "we were asked to stop".
            // Translated here, while the token still says which of the two actually happened.
            throw new BootstrapTimedOut("Chronicle to register the read models");
        }

        // Two different facts, and both of them mean "do not act". Absent: the projection was never
        // declared to the kernel, so nothing is maintaining it. Present with a Failure: it was
        // declared and could not be built. Either way the read below would answer empty for a reason
        // that has nothing to do with the household.
        var member = registration.Artifacts.FirstOrDefault(artifact => artifact.ArtifactType == typeof(Member))
            ?? throw new MemberListingCannotBeTrusted();

        if (member.Failure is not null)
        {
            throw new MemberListingCannotBeTrusted(member.Failure);
        }
    }

    /// <summary>
    /// Decides whether the household already has somebody in it.
    /// </summary>
    /// <param name="cancellationToken">Cancels the check when the host shuts down.</param>
    /// <returns>True when at least one member has joined.</returns>
    /// <exception cref="BootstrapTimedOut">Thrown when the member listing never becomes readable.</exception>
    /// <remarks>
    /// <b>This is the only thing standing between a re-run and a second administrator</b>, so it is
    /// written to fail closed in every direction.
    /// <para>
    /// <b>Read through <see cref="IReadModels.GetInstances{TReadModel}"/>, not through the query the
    /// member picker uses.</b> <c>Listing.AllMembers</c> observes the materialized MongoDB collection
    /// — over the wire it answers <c>isReady: false</c> with no data at all until the projection has
    /// caught up, and an app that has just started is precisely when it has not. Reading it here
    /// would let projection lag look identical to an empty household, on the one boot where that
    /// mistake writes a duplicate administrator into a real ledger.
    /// <c>GetInstances</c> builds the instances by applying the events, so it answers from the log
    /// rather than from whatever the read side has managed to write, and there is no lag to lose to.
    /// </para>
    /// <para>
    /// <b>A failed read is never an answer.</b> A throw is retried rather than treated as "no
    /// members", and only a read that actually returned decides anything; a listing that never
    /// becomes readable throws <see cref="BootstrapTimedOut"/> and the bootstrap gives up instead of
    /// guessing. An empty household that stays empty is recoverable by hand — the deployer restarts
    /// the stack — while a duplicate administrator is not, because there is no event in this tree
    /// that retires a member. Every branch here is written to fail towards the recoverable side.
    /// </para>
    /// <para>
    /// The subtler half of the same problem — a projection that is not registered yet answering
    /// <b>empty</b> rather than throwing — cannot be caught by retrying, because there is nothing to
    /// retry against. <see cref="WaitForTheMemberListing"/> settles that before this runs at all.
    /// </para>
    /// <para>
    /// Two processes racing is not a case that needs handling here: one household, one container. If
    /// it ever happened, <c>UniqueMemberNameConstraint</c> is kernel-enforced at append time and the
    /// loser is refused.
    /// </para>
    /// </remarks>
    async Task<bool> HouseholdHasAMember(CancellationToken cancellationToken)
    {
        var deadline = DateTimeOffset.UtcNow + _readModelTimeout;

        while (true)
        {
            cancellationToken.ThrowIfCancellationRequested();

            try
            {
                using var scope = scopeFactory.CreateScope();
                var readModels = scope.ServiceProvider.GetRequiredService<IReadModels>();
                return (await readModels.GetInstances<Member>()).Any();
            }
            catch (Exception exception)
            {
                BootstrapLogMessages.StillWaiting(logger, "the member listing", exception);
            }

            if (DateTimeOffset.UtcNow > deadline)
            {
                throw new BootstrapTimedOut("the member listing");
            }

            await Task.Delay(_pollInterval, cancellationToken);
        }
    }

    /// <summary>
    /// Puts the domain's own words to a refused command.
    /// </summary>
    /// <param name="result">What came back from the pipeline.</param>
    /// <returns>Why the command was refused.</returns>
    /// <remarks>
    /// The validation messages are what a mistyped <c>.env</c> produces — "a parent must have a PIN",
    /// "the PIN must be four digits" — and they name the mistake far better than anything this class
    /// could infer. The authorization reason is carried separately by the result, so it is stated
    /// separately rather than being lost behind an empty list of validation errors.
    /// </remarks>
    static string Reason(CommandResult result)
    {
        var reasons = string.Join(
            "; ",
            result.ValidationResults.Select(validation => validation.Message).Concat(result.ExceptionMessages));

        return result.IsAuthorized ? reasons : $"not authorized: {result.AuthorizationFailureReason} {reasons}";
    }
}
