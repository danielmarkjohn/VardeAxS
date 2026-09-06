using Varde.Chores.Define;
using Varde.Progression.Standing;

namespace Varde.Chores.Complete;

/// <summary>
/// One day a chore got done, without saying by whom.
/// </summary>
/// <param name="CompletionId">Identifies this completion.</param>
/// <param name="CompletedOn">The household-local date it was done on.</param>
/// <remarks>
/// Deliberately anonymous. The only question this side of the model answers is whether the household
/// still needs the job doing today, and the moment it could also answer <i>who got there first</i>
/// somebody would render it — which is the sibling comparison the product refuses outright. The
/// member's own history is <see cref="MemberCompletionLog"/> and stays keyed on the member.
/// </remarks>
public record CompletionDay(CompletionId CompletionId, DateOnly CompletedOn);

/// <summary>
/// Which days a chore has been done on, counting everybody in the household.
/// </summary>
/// <remarks>
/// The mirror image of <see cref="MemberCompletionLog"/>. That one is keyed on the member and answers
/// "what has she done"; this one is keyed on the chore and answers "has this been done at all today".
/// Both project the same <see cref="ChoreCompleted"/> event, which is appended to the member's stream
/// — so this model reaches it through <c>parentKey</c>, routing each completion to the chore named in
/// the payload rather than to the stream it landed on.
/// <para>
/// <b>Why this exists rather than the validator reading every member's log.</b> The obvious
/// implementation of the shared-work rule is to fetch all the <see cref="MemberCompletionLog"/>
/// instances and look for the chore in any of them. It cannot be specified: <c>GetInstances</c> goes
/// through a Chronicle grain, and the in-process spec harness runs without a silo, so the call throws
/// <c>GrainNotAvailableInTestScenario</c>. What makes that dangerous rather than merely inconvenient
/// is what happens next — Arc catches a throwing validator and surfaces the model as invalid with a
/// generic message, so the command is still refused and a spec asserting only
/// <c>ShouldNotBeSuccessful</c> and <c>ShouldHaveValidationErrors</c> stays green while the rule is
/// crashing rather than deciding. Keyed on the chore, the whole answer arrives through
/// <c>GetInstanceById</c>, which the harness does support, and the rule becomes provable. It is also
/// one lookup instead of one per member.
/// </para>
/// <para>
/// <b>No query method, on purpose.</b> A read model with none has no HTTP route and no generated
/// proxy. Nothing outside <c>CompleteValidator</c> has any business with this, and a screen that
/// wanted "who did it" would be asking for the one thing it must not have.
/// </para>
/// </remarks>
/// <param name="Id">The chore's id. The same key <c>ChoreDefinition</c> uses, so the validator's two
/// lookups share one key.</param>
/// <param name="Completions">Every completion of this chore, by anybody.</param>
/// <remarks>
/// No document exists until the first completion. Defining a chore changes no property on this
/// child-only model, and Chronicle deliberately does not persist an untouched empty collection.
/// The validator already treats a missing log as nobody having completed the chore.
/// </remarks>
[ReadModel]
public record ChoreCompletionLog(
    ChoreId Id,
    [property: ChildrenFrom<ChoreCompleted>(
        key: nameof(ChoreCompleted.CompletionId),
        parentKey: nameof(ChoreCompleted.ChoreId))]
    IEnumerable<CompletionDay> Completions)
{
    /// <summary>
    /// Whether anybody in the household completed this chore on a given day.
    /// </summary>
    /// <param name="on">The day to check.</param>
    /// <returns>True when somebody has already done it.</returns>
    public bool WasCompletedOn(DateOnly on) =>
        Completions.Any(completion => completion.CompletedOn == on);
}
