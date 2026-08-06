namespace Varde.Development;

/// <summary>
/// The exception that is thrown when the domain refuses a command the seed is made of.
/// </summary>
/// <remarks>
/// Being able to throw this is the point of driving the seed through the command pipeline. It means
/// the seed data has been checked by the same rules a real household's data is checked by, and that
/// a seed which would have produced an impossible state says so instead of producing it.
/// </remarks>
public class SeedingRejected : Exception
{
    /// <summary>
    /// Initializes a new instance of the <see cref="SeedingRejected"/> class.
    /// </summary>
    /// <param name="command">The command that was refused.</param>
    /// <param name="reason">What the domain said about it.</param>
    public SeedingRejected(object command, string reason)
        : base($"The development seed's {command.GetType().FullName} was refused: {reason}")
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="SeedingRejected"/> class.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    public SeedingRejected(string message)
        : base(message)
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="SeedingRejected"/> class.
    /// </summary>
    /// <param name="message">The message that describes the error.</param>
    /// <param name="innerException">The exception that caused this one.</param>
    public SeedingRejected(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}

/// <summary>
/// The exception that is thrown when something the seed depends on never turned up.
/// </summary>
public class SeedingTimedOut : Exception
{
    /// <summary>
    /// Initializes a new instance of the <see cref="SeedingTimedOut"/> class.
    /// </summary>
    /// <param name="what">What never turned up.</param>
    public SeedingTimedOut(string what)
        : base($"The development seed gave up waiting for {what}")
    {
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="SeedingTimedOut"/> class.
    /// </summary>
    /// <param name="what">What never turned up.</param>
    /// <param name="innerException">The exception that caused this one.</param>
    public SeedingTimedOut(string what, Exception innerException)
        : base($"The development seed gave up waiting for {what}", innerException)
    {
    }
}

/// <summary>
/// What the development seeder says while it works.
/// </summary>
public static partial class SeedingLogMessages
{
    /// <summary>Records that the seed is starting.</summary>
    /// <param name="logger">The logger to write to.</param>
    [LoggerMessage(
        LogLevel.Information,
        "Seeding the development household - the event store holds no members")]
    public static partial void Starting(ILogger logger);

    /// <summary>Records that there was nothing to do.</summary>
    /// <param name="logger">The logger to write to.</param>
    [LoggerMessage(
        LogLevel.Information,
        "Development household already seeded - leaving it alone")]
    public static partial void AlreadySeeded(ILogger logger);

    /// <summary>Records where one member ended up.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="member">Who.</param>
    /// <param name="experience">The experience they seeded with.</param>
    /// <param name="level">The level that puts them at.</param>
    [LoggerMessage(
        LogLevel.Information,
        "Seeded {Member} at {Experience} xp, level {Level}")]
    public static partial void MemberSeeded(ILogger logger, string member, int experience, int level);

    /// <summary>Records that the seed is done, and how to sign in to what it made.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="members">How many members were added.</param>
    /// <param name="chores">How many chores were defined.</param>
    /// <param name="rewards">How many rewards were offered.</param>
    /// <param name="completions">How many chore completions were replayed.</param>
    /// <param name="pin">The PIN every seeded member signs in with.</param>
    [LoggerMessage(
        LogLevel.Information,
        "Seeded the development household - {Members} members, {Chores} chores, {Rewards} rewards, " +
        "{Completions} completions. Every member signs in with PIN {Pin} (development only)")]
    public static partial void Finished(
        ILogger logger,
        int members,
        int chores,
        int rewards,
        int completions,
        string pin);

    /// <summary>Records that something the seed needs has not turned up yet.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="what">What is being waited for.</param>
    /// <param name="exception">Why the last attempt did not answer.</param>
    [LoggerMessage(
        LogLevel.Debug,
        "Still waiting for {What}")]
    public static partial void StillWaiting(ILogger logger, string what, Exception exception);

    /// <summary>Records that the seed gave up.</summary>
    /// <param name="logger">The logger to write to.</param>
    /// <param name="exception">What went wrong.</param>
    /// <remarks>
    /// A warning rather than an error, and never a rethrow. The developer asked for the app; the
    /// household is a convenience, and taking the host down because a convenience failed would be a
    /// worse morning than an empty board.
    /// </remarks>
    [LoggerMessage(
        LogLevel.Warning,
        "Could not seed the development household - the app is running with whatever the event store already held")]
    public static partial void Failed(ILogger logger, Exception exception);
}
