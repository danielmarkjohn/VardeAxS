using Varde.Chores.Catalog;
using Varde.Identity;
using Varde.Progression;
using Varde.Progression.Standing;
using Varde.Rewards;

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
    /// Gathers the chore and current level, then checks canonical member history.
    /// </summary>
    /// <param name="standing">The member's standing, injected by event source id.</param>
    /// <param name="readModels">Reads the chore by its own id.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <param name="account">Checks canonical history and supplies its exact stream revision.</param>
    /// <returns>The exact-scope completion, or a rejection when the chore is absent or already done.</returns>
    /// <remarks>
    /// The amounts are copied onto the event rather than looked up when the board is read. What a
    /// member earned is a fact about a moment: re-pricing a chore later must not silently rewrite
    /// what Emily was told she had earned last Tuesday. The account check repeats the projected
    /// duplicate rule against member event history and couples that decision to the exact revision
    /// appended, so projection lag and a double tap cannot pay twice.
    /// </remarks>
    public async Task<Result<EventsWithConcurrencyScopes, ValidationResult>> Provide(
        MemberStanding standing,
        IReadModels readModels,
        IHouseholdClock clock,
        IMemberRewardAccount account)
    {
        var chore = await readModels.GetInstanceById<ChoreDefinition>(ChoreId.Value.ToString());
        if (chore is null)
        {
            return ValidationResult.Error(ChoresMessages.Complete_ChoreMustExist);
        }

        var @event = new ChoreCompleted(
            CompletionId.New(),
            ChoreId,
            chore.Title,
            chore.Kind,
            clock.Today(),
            chore.Experience,
            UnlockLadder.RewardFor(chore.Kind, chore.Reward),
            Levelling.LevelFor(standing.TotalExperience));
        return await account.Completing(MemberId, @event);
    }

    /// <summary>Records the completion prepared against canonical history.</summary>
    /// <param name="transition">The exact-scope completion.</param>
    /// <returns>The transition for Chronicle to append atomically.</returns>
    public EventsWithConcurrencyScopes Handle(EventsWithConcurrencyScopes transition) => transition;
}

/// <summary>
/// Validates that this member may complete this chore right now.
/// </summary>
public class CompleteValidator : CommandValidator<Complete>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="CompleteValidator"/> class.
    /// </summary>
    /// <param name="completionLog">The acting member's completion history, or null before their first completion.</param>
    /// <param name="readModels">Reads the chore's definition and the household's history of it, both
    /// filed under a key this command does not resolve to.</param>
    /// <param name="session">Who is making the request.</param>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <remarks>
    /// The log rather than the standing, because the standing no longer carries the history — see
    /// <see cref="MemberCompletionLog"/> for why the two cannot be one read model. The log keys on the
    /// member exactly as the standing does, so it arrives by the same event-source-id injection with
    /// nothing extra to wire. This is the rule that stops a single chore being completed and paid for
    /// over and over in one day, so it has to read the projection that is actually populated.
    /// <para>
    /// <b>There are two once-a-day rules here and neither subsumes the other</b>, because they are
    /// keyed differently. <c>Complete_AlreadyDoneToday</c> asks whether <i>this member</i> has done
    /// <i>this chore</i> today, and is the right rule for work every member owes separately. The
    /// shared-work rule asks whether <i>anybody</i> has, and is the right rule when there is one car.
    /// Deleting either on the grounds that the other covers it re-opens a money defect: without the
    /// first, one member is paid repeatedly for their own bed; without the second, one washed car is
    /// paid for once per child.
    /// </para>
    /// </remarks>
    public CompleteValidator(
        MemberCompletionLog? completionLog,
        IReadModels readModels,
        IMemberSession session,
        IHouseholdClock clock)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => ChoresMessages.Complete_MustBeOwnChore);

        RuleFor(command => command)
            .Must(command => completionLog?.HasCompleted(command.ChoreId, clock.Today()) != true)
            .WithMessage(_ => ChoresMessages.Complete_AlreadyDoneToday);

        // One job, so one completion — by anybody. Neither read below can be injected the way the
        // log above is: a read model parameter, on a validator constructor or on Provide or on
        // Handle, is resolved by the command's event source id, that key and no other, and this
        // command's stream is the member's. Both of these are filed under the chore. Asking for
        // either as a parameter would fetch one keyed by the member, resolve null, and refuse every
        // completion in the household. Rewards/Claim reads RewardOffering explicitly for exactly
        // this reason; the difference here is that one chore id serves both lookups.
        //
        // This is a validator read standing in for a uniqueness rule, which slice.md warns against,
        // and the warning holds: the read happens before the append, so two members tapping the same
        // card within the same few milliseconds can both pass it. A Chronicle IConstraint would hold
        // under that race and IUniqueConstraintBuilder.On does accept several properties, so the
        // composite (ChoreId, CompletedOn) key is expressible — the record left that an open
        // question and it is answerable: yes. What is *not* expressible is the condition. A
        // constraint applies to every event of its type unconditionally and ChoreCompleted carries
        // no notion of shared work, so it would equally refuse two children making their own beds,
        // which is the worse defect by a distance. A race between two people standing in the same
        // kitchen is worth accepting; refusing half a household's earnings is not. Written down
        // rather than glossed, because the next reader is entitled to know this rule is not
        // race-proof.
        RuleFor(command => command)
            .MustAsync(async (command, _) =>
            {
                // Null-checked rather than selected with RuleFor(c => c.ChoreId.Value): a payload
                // that omits the field leaves the concept null, and dereferencing it would throw out
                // of the validator. Arc catches that and refuses the command with a generic message,
                // so the throw would look like the rule working.
                if (command.ChoreId is null)
                {
                    return true;
                }

                var today = clock.Today();

                // Their own repeat belongs to Complete_AlreadyDoneToday. Standing aside here is what
                // keeps the two messages honest: telling a child somebody else got there first when
                // she did it herself would be the app inventing a sibling.
                if (completionLog?.HasCompleted(command.ChoreId, today) == true)
                {
                    return true;
                }

                var chore = command.ChoreId.Value.ToString();
                if (await readModels.GetInstanceById<ChoreDefinition>(chore) is not { IsSharedWork: true })
                {
                    return true;
                }

                // Nullable because "no completion history yet" is a real state, and the ordinary one:
                // it is every shared chore, every morning, before anybody has touched it.
                var history = await readModels.GetInstanceById<ChoreCompletionLog>(chore);
                return history?.WasCompletedOn(today) != true;
            })
            .WithMessage(_ => ChoresMessages.Complete_AlreadyDoneByAnother);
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
