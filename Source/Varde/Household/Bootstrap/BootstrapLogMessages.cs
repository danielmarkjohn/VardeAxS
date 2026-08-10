namespace Varde.Household.Bootstrap;

/// <summary>
/// The exception that is thrown when something the bootstrap depends on never turned up.
/// </summary>
/// <remarks>
/// Reaching this means the bootstrap could not establish whether the household is empty, and it
/// refuses to guess. Adding a member on an unreadable listing would be the one unrecoverable
/// mistake available to this code — there is no event in this tree that retires a member, so a
/// second administrator stands on the picker forever and takes their name with them.
/// </remarks>
public class BootstrapTimedOut : Exception
{
    /// <summary>
    /// Initializes a new instance of the <see cref="BootstrapTimedOut"/> class.
    /// </summary>
    /// <param name="what">What never turned up.</param>
    public BootstrapTimedOut(string what)
        : base($"The household bootstrap gave up waiting for {what}")
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="BootstrapTimedOut"/> class.
    /// </summary>
    /// <param name="what">What never turned up.</param>
    /// <param name="innerException">The exception that caused this one.</param>
    public BootstrapTimedOut(string what, Exception innerException)
        : base($"The household bootstrap gave up waiting for {what}", innerException)
    {
    }
}

/// <summary>
/// The exception that is thrown when the member listing cannot be believed.
/// </summary>
/// <remarks>
/// Chronicle isolates a read model that fails to build rather than throwing, so one unbuildable
/// projection does not cost the whole read side. That is the right trade for a running app and the
/// wrong one for this decision: an unregistered projection is <i>read as empty</i>, and "the
/// household is empty" is the single fact this service acts on. Rather than add an administrator to
/// a household it cannot actually see, the bootstrap stops here.
/// </remarks>
public class MemberListingCannotBeTrusted : Exception
{
    /// <summary>
    /// Initializes a new instance of the <see cref="MemberListingCannotBeTrusted"/> class.
    /// </summary>
    public MemberListingCannotBeTrusted()
        : base(Explanation)
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="MemberListingCannotBeTrusted"/> class.
    /// </summary>
    /// <param name="innerException">The failure that stopped the projection from being built.</param>
    public MemberListingCannotBeTrusted(Exception innerException)
        : base(Explanation, innerException)
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="MemberListingCannotBeTrusted"/> class.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    /// <param name="innerException">The exception that caused this one.</param>
    public MemberListingCannotBeTrusted(string message, Exception innerException)
        : base(message, innerException)
    {
    }

    /// <summary>What every instance of this exception says, unless a caller says otherwise.</summary>
    static string Explanation =>
        "The member listing projection did not register, so an empty household cannot be told apart " +
        "from one that simply cannot be read. No first administrator was created.";
}

/// <summary>
/// What the household bootstrap says while it works.
/// </summary>
/// <remarks>
/// Every message that fires on a configured deployment names the two configuration keys and asks for
/// them to be removed. That repetition is on purpose: the PIN sits in <c>.env</c> in cleartext until
/// somebody deletes the line, and the log is the one place the deployer is definitely looking on the
/// evening they stand the tablet up.
/// <para>
/// <b>Nothing here logs the PIN.</b> The development seeder prints its own, because that PIN is
/// <c>1234</c> and only ever exists in a container nobody keeps. This one is a real household's
/// credential.
/// </para>
/// </remarks>
public static partial class BootstrapLogMessages
{
    /// <summary>Records that no first administrator was asked for.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <remarks>
    /// Debug rather than Information: once the household is in and the two lines are gone, this is
    /// every boot for the rest of the deployment's life, and a line that appears forever is a line
    /// nobody reads.
    /// </remarks>
    [LoggerMessage(
        LogLevel.Debug,
        "No first administrator is configured - the household bootstrap has nothing to do")]
    public static partial void NotConfigured(ILogger logger);

    /// <summary>Records that the household was already populated, so nobody was added.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="nameKey">The configuration key holding the name.</param>
    /// <param name="pinKey">The configuration key holding the PIN.</param>
    [LoggerMessage(
        LogLevel.Information,
        "The household already has members - no first administrator was created. " +
        "Remove {NameKey} and {PinKey} from the environment; the PIN is sitting there in cleartext")]
    public static partial void AlreadyHasMembers(ILogger logger, string nameKey, string pinKey);

    /// <summary>Records that the first administrator now exists.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="member">Who was created.</param>
    /// <param name="nameKey">The configuration key holding the name.</param>
    /// <param name="pinKey">The configuration key holding the PIN.</param>
    [LoggerMessage(
        LogLevel.Information,
        "Created the household's first administrator, {Member}. Sign in on the member picker, then " +
        "remove {NameKey} and {PinKey} from the environment - the PIN is sitting there in cleartext")]
    public static partial void Created(ILogger logger, string member, string nameKey, string pinKey);

    /// <summary>Records that the domain refused to create the configured administrator.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="reason">What the domain said about it.</param>
    /// <param name="nameKey">The configuration key holding the name.</param>
    /// <param name="pinKey">The configuration key holding the PIN.</param>
    /// <remarks>
    /// Error, not Warning: the household cannot be entered until this is fixed, which is the whole
    /// deployment blocked. The reason is the domain's own message, so a four-character PIN typed as
    /// three reads as "the PIN must be four digits" rather than as a stack trace.
    /// </remarks>
    [LoggerMessage(
        LogLevel.Error,
        "The household refused the configured first administrator: {Reason}. " +
        "Nobody can sign in until {NameKey} and {PinKey} are corrected and the app restarted")]
    public static partial void Refused(ILogger logger, string reason, string nameKey, string pinKey);

    /// <summary>Records that something the bootstrap needs has not turned up yet.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="what">What is being waited for.</param>
    /// <param name="exception">Why the last attempt did not answer.</param>
    [LoggerMessage(
        LogLevel.Debug,
        "Still waiting for {What}")]
    public static partial void StillWaiting(ILogger logger, string what, Exception exception);

    /// <summary>Records that the bootstrap gave up.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="exception">What went wrong.</param>
    /// <remarks>
    /// Error and never a rethrow. The household still cannot be entered, so this is as serious as a
    /// crash — but a home server that boot-loops is harder to recover from than one that is up with
    /// an empty member picker, and the app has to stay running for anyone to read this line.
    /// </remarks>
    [LoggerMessage(
        LogLevel.Error,
        "Could not create the household's first administrator - the app is running with whatever the " +
        "event store already held")]
    public static partial void Failed(ILogger logger, Exception exception);
}
