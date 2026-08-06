using Varde.Chores.Catalog;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;

namespace Varde.Chores.Complete;

/// <summary>
/// Identifies a single act of completing a chore.
/// </summary>
/// <param name="Value">The underlying <see cref="Guid"/> value.</param>
/// <remarks>
/// Not a stream key — completions live on the member's stream. This exists because the same member
/// completes the same chore on many different days, so neither the chore nor the date alone
/// identifies the entry in a member's completion history.
/// </remarks>
public record CompletionId(Guid Value) : ConceptAs<Guid>(Value)
{
    /// <summary>Implicitly converts a <see cref="Guid"/> to a <see cref="CompletionId"/>.</summary>
    /// <param name="value">The value to convert from.</param>
    public static implicit operator CompletionId(Guid value) => new(value);

    /// <summary>Mints a new <see cref="CompletionId"/>.</summary>
    /// <returns>A new <see cref="CompletionId"/>.</returns>
    public static CompletionId New() => new(Guid.NewGuid());
}

/// <summary>
/// Everything the handler needs to record a completion, gathered before it runs.
/// </summary>
/// <param name="Chore">The chore being completed.</param>
/// <param name="Level">The level the member stands at right now.</param>
/// <param name="Today">Today's date in the household's time zone.</param>
public record CompletionContext(ChoreDefinition Chore, Level Level, DateOnly Today);

/// <summary>
/// Marks a chore done for today.
/// </summary>
/// <param name="MemberId">The member who did it.</param>
/// <param name="ChoreId">The chore they did.</param>
/// <remarks>
/// The member is named in the payload rather than taken from the session, because a parent
/// legitimately completes on behalf of a young child who is not holding the tablet. The validator is
/// what makes that safe: it checks the signed-in member is either this member or a parent.
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Complete(MemberId MemberId, ChoreId ChoreId) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this completion is appended to.
    /// </summary>
    /// <returns>The member's event source id.</returns>
    /// <remarks>
    /// The command carries two candidate ids, so the choice has to be stated rather than inferred.
    /// It is the member's: a completion is a fact about a person's day. Keying it on the chore
    /// instead would scatter one member's progression across every chore they have ever done.
    /// </remarks>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>
    /// Gathers the chore and the member's current level.
    /// </summary>
    /// <param name="standing">The member's standing, injected by event source id.</param>
    /// <param name="readModels">Reads the chore by its own id.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <returns>The completion context, or a rejection when the chore no longer exists.</returns>
    public async Task<Result<CompletionContext, ValidationResult>> Provide(
        MemberStanding standing,
        IReadModels readModels,
        IHouseholdClock clock)
    {
        var chore = await readModels.GetInstanceById<ChoreDefinition>(ChoreId.Value.ToString());
        return chore is null
            ? ValidationResult.Error(ChoresMessages.Complete_ChoreMustExist)
            : new CompletionContext(chore, Levelling.LevelFor(standing.TotalExperience), clock.Today());
    }

    /// <summary>
    /// Records the completion.
    /// </summary>
    /// <param name="context">The chore, the member's level and today's date.</param>
    /// <returns>The completion event.</returns>
    /// <remarks>
    /// The amounts are copied onto the event rather than looked up when the board is read. What a
    /// member earned is a fact about a moment: re-pricing a chore later must not silently rewrite
    /// what Emily was told she had earned last Tuesday, and a parent must not end up owing a
    /// different amount than the one the app promised.
    /// </remarks>
    public ChoreCompleted Handle(CompletionContext context) =>
        new(
            CompletionId.New(),
            ChoreId,
            context.Chore.Title,
            context.Chore.Kind,
            context.Today,
            context.Chore.Experience,
            UnlockLadder.RewardFor(context.Chore.Kind, context.Chore.Reward),
            context.Level);
}

/// <summary>
/// Validates that this member may complete this chore right now.
/// </summary>
public class CompleteValidator : CommandValidator<Complete>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="CompleteValidator"/> class.
    /// </summary>
    /// <param name="completionLog">The member's completion history, injected by event source id.</param>
    /// <param name="session">Who is making the request.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <remarks>
    /// The log rather than the standing, because the standing no longer carries the history — see
    /// <see cref="MemberCompletionLog"/> for why the two cannot be one read model. The log keys on the
    /// member exactly as the standing does, so it arrives by the same event-source-id injection with
    /// nothing extra to wire. This is the rule that stops a single chore being completed and paid for
    /// over and over in one day, so it has to read the projection that is actually populated.
    /// </remarks>
    public CompleteValidator(MemberCompletionLog completionLog, IMemberSession session, IHouseholdClock clock)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => ChoresMessages.Complete_MustBeOwnChore);

        RuleFor(command => command)
            .Must(command => !completionLog.HasCompleted(command.ChoreId, clock.Today()))
            .WithMessage(_ => ChoresMessages.Complete_AlreadyDoneToday);
    }
}

/// <summary>
/// Emitted when a member does a chore.
/// </summary>
/// <remarks>
/// Appended to the member's stream, not the chore's: this is a fact about a person's day, and it is
/// what everything about that person — level, balance, history — is projected from.
/// <para>
/// The title and kind are copied onto the event on purpose. A parent who renames "Tøm oppvaskmaskin"
/// months later, or converts a plikt into an oppdrag, must not retroactively change what Emily's
/// history says she did or what she was owed for it.
/// </para>
/// </remarks>
/// <param name="CompletionId">Identifies this completion within the member's history.</param>
/// <param name="ChoreId">The chore that was done.</param>
/// <param name="Title">What the chore was called at the time.</param>
/// <param name="Kind">Whether it was a duty or a paid job at the time.</param>
/// <param name="CompletedOn">The household-local date it was done on.</param>
/// <param name="ExperienceAwarded">The experience earned.</param>
/// <param name="RewardAwarded">The money earned. Always nothing for a duty.</param>
/// <param name="LevelAtCompletion">The level the member stood at when they did it.</param>
[EventType]
public record ChoreCompleted(
    CompletionId CompletionId,
    ChoreId ChoreId,
    ChoreTitle Title,
    ChoreKind Kind,
    DateOnly CompletedOn,
    ExperiencePoints ExperienceAwarded,
    RewardAmount RewardAwarded,
    Level LevelAtCompletion);
