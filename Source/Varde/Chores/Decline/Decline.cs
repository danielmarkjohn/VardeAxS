using Varde.Household.Members.Add;
using Varde.Identity;

namespace Varde.Chores.Decline;

/// <summary>
/// Says a chore is not happening today — «Ikke i dag».
/// </summary>
/// <remarks>
/// <b>This costs nothing, and the whole value of it is that it costs nothing.</b> No experience, no
/// money, no total moves. Nothing is deducted, nothing is recorded as a failure, and nothing about it
/// reaches anybody else's screen. A decline that carried the smallest cost would be a refusal with a
/// price on it, and a refusal with a price on it is not a refusal.
/// <para>
/// What it buys is the conversion of every card from a <b>demand</b> into an <b>offer</b>. Where a
/// demand-avoidant profile is in play, the existence of a refusal that costs nothing is frequently
/// what makes action possible at all: the demand stops being a demand once declining it is free, and
/// people who could not do the task under obligation often do it once the obligation is gone. It also
/// gives inertia somewhere to go other than the card sitting there un-actioned all day, being a
/// standing accusation.
/// </para>
/// <para>
/// It is a <b>choice</b>, never a <b>miss</b>. That distinction is why nothing in this slice is named
/// "skip", "postpone", "missed" or "failed", why the event is
/// <see cref="ChoreSetAsideForToday"/> rather than <c>ChoreDeclined</c>, and why
/// <see cref="MemberSetAside"/> is shaped so that no count of declines can be asked of it. A system
/// that only distinguishes "did" from "did not" silently encodes "able" as "willing", and every
/// consequence attached to non-completion then lands on the wrong thing.
/// </para>
/// <para>
/// <b>No reason is asked for, and none may ever be added.</b> «Hvorfor ikke?» demands an account. In
/// inertia there frequently is no answer — people describe wanting intensely to act and being unable
/// to — and being unable to produce a reason is experienced as being caught in a lie. It would also
/// convert non-completion from a non-event into an incident requiring explanation, which is the
/// whole thing this slice exists to prevent.
/// </para>
/// <para>
/// <b>Declining and then doing it are both available.</b> Nothing here blocks
/// <c>Chores/Complete</c>: a member who sets a chore aside and later does it anyway records an
/// ordinary completion and is paid for it in the ordinary way. Setting something aside is a statement
/// about the plan for today, not a promise about it.
/// </para>
/// </remarks>
/// <param name="MemberId">The member whose day it is.</param>
/// <param name="ChoreId">The chore that is not happening today.</param>
[Command]
[Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Decline(MemberId MemberId, ChoreId ChoreId) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this is appended to.
    /// </summary>
    /// <returns>The member's event source id.</returns>
    /// <remarks>
    /// The command carries two candidate ids, so the choice has to be stated rather than inferred. It
    /// is the member's, for the same reason a completion is: what is on a person's board today is a
    /// fact about that person's day. Keying it on the chore instead would gather every household
    /// member's declines of one chore into a single stream, which is the exact shape of a document
    /// somebody would later read as "nobody wants to do this" about the people rather than about the
    /// chore.
    /// </remarks>
    public EventSourceId GetEventSourceId() => MemberId;

    /// <summary>
    /// Reads today's date in the household's time zone.
    /// </summary>
    /// <param name="clock">Supplies today's date.</param>
    /// <returns>Today.</returns>
    public DateOnly Provide(IHouseholdClock clock) => clock.Today();

    /// <summary>
    /// Records that the chore is set aside for the day.
    /// </summary>
    /// <param name="today">Today's date in the household's time zone.</param>
    /// <returns>The event.</returns>
    /// <remarks>
    /// The date is on the event because the decline is only ever true of one day. Tomorrow's board is
    /// computed fresh from the weekday mask and this chore is on it again, unchanged — there is no
    /// carry-over, no accumulation, and nothing to cancel. A decline a member had to remember to undo
    /// would be a demand they created for themselves yesterday.
    /// </remarks>
    public ChoreSetAsideForToday Handle(DateOnly today) => new(ChoreId, today);
}

/// <summary>
/// Validates that this member may set this chore aside.
/// </summary>
public class DeclineValidator : CommandValidator<Decline>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="DeclineValidator"/> class.
    /// </summary>
    /// <param name="session">Who is making the request.</param>
    /// <remarks>
    /// Own board, or a parent's on a child's behalf — the same rule <c>Chores/Complete</c> uses, and
    /// deliberately so. A parent clearing a child's board on a hard day is the app doing its job: it
    /// removes the demand without the child having to pick up a tablet to do it, which is exactly the
    /// help a low-capacity day needs. The rule that matters is the other half — a sibling cannot
    /// clear somebody else's board.
    /// <para>
    /// There is deliberately <b>no</b> rule that the chore must exist, must be scheduled today, or
    /// must not already be done. Every one of those would be a way for the app to answer "not today"
    /// with an error message, and a refusal that can be refused is not free.
    /// </para>
    /// </remarks>
    public DeclineValidator(IMemberSession session)
    {
        RuleFor(command => command.MemberId)
            .Must(memberId => session.Is(memberId) || session.IsParent)
            .WithMessage(_ => ChoresMessages.Decline_MustBeOwnBoard);
    }
}

/// <summary>
/// Emitted when a member says a chore is not happening today.
/// </summary>
/// <remarks>
/// <b>Named for the choice, not for the shortfall.</b> "Set aside" is something a person does;
/// "skipped", "declined", "missed" and "postponed" all describe a gap where something should have
/// been. An event name outlives every screen that reads it, so the one word that will still be in the
/// database in ten years is the one that has to be right.
/// <para>
/// Appended to the member's stream and carrying no member id: the stream is the id. It carries the
/// date because the fact is only ever true of one day, and a <c>DateOnly</c> rather than a timestamp
/// because the household's day is what is being described, not an instant.
/// </para>
/// <para>
/// <b>It is not an input to anything that adds up.</b> No total, no level, no balance and no streak
/// reads it — the only projection of it is <see cref="MemberSetAside"/>, and that one is built so
/// there is nothing to add up.
/// </para>
/// </remarks>
/// <param name="ChoreId">The chore that is not happening today.</param>
/// <param name="SetAsideOn">The household-local date it was set aside for.</param>
[EventType]
public record ChoreSetAsideForToday(ChoreId ChoreId, DateOnly SetAsideOn);

/// <summary>
/// One chore a member has set aside, and the day they set it aside for.
/// </summary>
/// <param name="ChoreId">The chore.</param>
/// <param name="SetAsideOn">The most recent day it was set aside for.</param>
public record SetAsideEntry(ChoreId ChoreId, DateOnly SetAsideOn);

/// <summary>
/// What a member has said «ikke i dag» to.
/// </summary>
/// <remarks>
/// <b>The shape of this read model is the safeguard, and it must not be relaxed.</b> The children are
/// keyed on <c>ChoreId</c>, so there is exactly one entry per chore holding the <i>latest</i> day it
/// was set aside — never a row per decline. A member who sets the same chore aside every day for a
/// month leaves one entry behind, carrying one date.
/// <para>
/// That is deliberate and it is the whole design. A stored history of declines is one <c>GROUP BY</c>
/// away from "declined 4 times this week", which is a compliance metric with a friendly name, and it
/// would be written by somebody with entirely good intentions inside a year. Here the count is not
/// merely absent — it is <b>unrepresentable without a new projection</b>, which is a deliberate,
/// visible act rather than a one-line addition. The same technique keeps intentions out of the
/// kitchen's balance engine.
/// </para>
/// <para>
/// <b>There is deliberately no query method, so there is no HTTP route and no generated proxy.</b>
/// Arc builds the wire surface from query methods, so this is reachable only in-process through
/// <c>IReadModels.GetInstanceById</c> — which is all <c>Chores/Board</c> needs to leave a set-aside
/// card off today's board. Adding a query method here would publish every member's declines to the
/// browser and hand the household the screen this whole slice exists to avoid. The counter-argument,
/// that a parent might want to know, has the same answer the shopping list gives: if the household
/// wants to know who bought the milk, they ask.
/// </para>
/// <para>
/// Kept apart from <c>MemberCompletionLog</c> rather than added to it, and not only because one read
/// model may not carry a <c>[ChildrenFrom]</c> collection and a root-level <c>[AddFrom]</c> of the
/// same event. Completions and declines living in separate documents means no query can join them
/// into a rate without somebody deliberately writing the join.
/// </para>
/// </remarks>
/// <param name="Id">The member's id. The same key every other per-member read model uses.</param>
/// <param name="SetAside">One entry per chore, holding only the latest day it was set aside for.</param>
[ReadModel]
[FromEvent<MemberJoinedHousehold>]
public record MemberSetAside(
    MemberId Id,
    [property: ChildrenFrom<ChoreSetAsideForToday>(key: nameof(ChoreSetAsideForToday.ChoreId))]
    IEnumerable<SetAsideEntry> SetAside)
{
    /// <summary>
    /// Whether the member has set a chore aside for a given day.
    /// </summary>
    /// <param name="choreId">The chore to check.</param>
    /// <param name="on">The day to check.</param>
    /// <returns>True when the member said «ikke i dag» about this chore on this day.</returns>
    /// <remarks>
    /// Asks about one chore on one day, and can answer nothing else. There is no overload counting
    /// declines, none listing them, and none taking a range — the deliberate absence of a question
    /// is what keeps the answer from existing.
    /// <para>
    /// Null-tolerant on the collection: a projection sink writes only the properties an event has
    /// touched, so a member who has never set anything aside has no such property in their document
    /// and it materializes as null rather than as an empty list.
    /// </para>
    /// </remarks>
    public bool IsSetAsideOn(ChoreId choreId, DateOnly on) =>
        (SetAside ?? []).Any(entry => entry.ChoreId == choreId && entry.SetAsideOn == on);
}
