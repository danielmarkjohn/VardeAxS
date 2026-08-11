using MongoDB.Driver;
using Varde.Chores.Catalog;
using Varde.Household;

namespace Varde.Chores.Describe;

/// <summary>
/// Says how a chore goes: where to start, the order, what finished looks like, and why it exists.
/// </summary>
/// <remarks>
/// <b>The model, stated before the code.</b> Module <c>Chores</c>, no feature level, slice
/// <c>Describe</c>, and a <b>state change</b>. The fact is that the household has described a chore,
/// and it lands on the <b>chore's own stream</b> — <c>Chores/Define</c> opens that stream and
/// <c>Chores/Retire</c> closes it, and a description is a fact about the chore rather than about a
/// member or a day. One read model is added — <see cref="ChoreDescription"/>, on the chore's key,
/// beside <c>ChoreDefinition</c> rather than inside it — and no existing one changes.
/// <para>
/// <b>Why the description is a second read model on the same key rather than four more fields on
/// <c>ChoreDefinition</c>.</b> A chore carries two different kinds of statement. The <i>terms</i> —
/// title, kind, price, level, weekday mask, whose it is — are the chore's contract with the household,
/// they are all written by the one event that creates the chore, and <c>Chores/Complete</c> injects the
/// whole record on every tap of every card. The <i>description</i> is written by a different act at a
/// different time, is absent on almost every chore, and is read only by the two surfaces that show it.
/// Folding it in would drag five strings of prose through the completion path for a seven-year-old
/// tapping a card, and would force four nullable-and-normalised properties onto a record where every
/// other property is guaranteed by its creating event. Split, each read model is written entirely by
/// one event and every property on it is always there. <c>MemberStanding</c> and
/// <c>MemberCompletionLog</c> are the same split on the same key for a related reason.
/// </para>
/// <para>
/// <b>Four fields, one command, one event, replacing all four at once.</b> Not four commands and not a
/// delta: the fields are authored on one screen and submitted as a set, four round trips is three ways
/// to end up half-applied, and a delta event would make the current value a fold rather than a read.
/// The same shape and the same reasoning as <c>Kitchen/Tag</c> and
/// <c>Household/Members/Preferences/Set</c>. Clearing a field is therefore ordinary: send it empty and
/// the sentinel replaces what was there.
/// </para>
/// <para>
/// <b>Why the rationale is here and not on <c>Chores/Define</c>.</b> It is a fact about the chore, so
/// either command could carry it, and the deciding argument is not where it fits but what it costs.
/// <c>Define</c> is the one command a parent must complete to get a chore onto the board at all, and
/// every field on it is a field they must answer now; a sixth free-text box on the creation form is a
/// demand made at exactly the moment somebody is trying to publish a chore, and the field that gets
/// skipped under that pressure is the optional prose one. <c>Describe</c> is opt-in and revisable, and
/// it is already the home of the three other sentences addressed to the person doing the work — the
/// rationale is a fourth sentence of the same kind, spoken to a reader, rather than a term of the
/// contract like the price or the weekday mask.
/// <para>
/// ⚠️ <b>The second argument used to settle it, and its premise has since expired.</b> It read:
/// <i>there is no command in this tree that edits a chore's definition — no rename, no re-price, no
/// reschedule</i>, so a field on <c>Define</c> could be answered once, at creation, and never again.
/// <c>Chores/Amend</c> now does exactly that, restating the title, reward, experience, weekday mask,
/// unlock level, assignee and shared-work flag. The expired premise is recorded rather than deleted,
/// because the decay is the lesson: an absence is the claim most likely to go stale, since building
/// the missing command is precisely what a later reader does.
/// </para>
/// <para>
/// <b>The conclusion survives, on ground the premise never rested on.</b> <c>Amend</c> carries seven
/// of <c>ChoreDefined</c>'s eight terms and deliberately carries no description — it says so in as
/// many words, because two commands writing one read model is a merge conflict waiting for a slow
/// network. A rationale on <c>Define</c> would therefore sit on <c>ChoreDefinition</c>, the very
/// record <c>Amend</c> revises, and would still be the one field on it nobody could revise: reaching
/// it would mean giving <c>Amend</c> a description property, which is the thing <c>Amend</c> refused.
/// Retire-and-redefine would still be the only route, still severing the connection to everything
/// already completed against the chore. A reason a household thinks of on the third argument about
/// the dishwasher still has to be addable on the third argument about the dishwasher, and
/// <c>Describe</c> is still the only command that can do it.
/// </para>
/// </para>
/// <para>
/// <b>What is deliberately not modelled.</b> Step ticks: no command, no event, nothing to replay. They
/// are client state for the session and then gone, and that is the feature rather than a limitation —
/// a durable per-step record is a partial-completion surface and the seam a "she only got three of five
/// done" reading grows out of, it is a second thing that can disagree with <c>ChoreCompleted</c>, and
/// nobody was ever promised anything about a step. Also absent: any check against
/// <see cref="DoneLooksLike"/> — one approval box beside it and the app has acquired quality scoring —
/// and any count, flag or query of "which chores have been described", which would be a completeness
/// score for a parent.
/// </para>
/// </remarks>
/// <param name="ChoreId">The chore being described.</param>
/// <param name="FirstMove">
/// The one physical action that starts it, or empty to clear it. Not step one — smaller.
/// </param>
/// <param name="Steps">
/// The order it goes in, at most <c>ChoreSteps.Most</c> of them, or empty for the normal case.
/// </param>
/// <param name="DoneLooksLike">What the finished state looks like, or empty to clear it.</param>
/// <param name="WhyItMatters">Why the chore exists, in the household's own words, or empty to clear it.</param>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Describe(
    ChoreId ChoreId,
    FirstMove? FirstMove,
    IEnumerable<StepText>? Steps,
    DoneLooksLike? DoneLooksLike,
    WhyItMatters? WhyItMatters)
{
    /// <summary>
    /// Records the description on the chore's stream.
    /// </summary>
    /// <returns>The description event.</returns>
    /// <remarks>
    /// Every field is resolved to its sentinel here, because no event property may be nullable — a
    /// nullable one would make every future reader branch on a state that never existed. Empty and
    /// absent are the same fact about a chore nobody has described, so they are the same value from
    /// here on.
    /// <para>
    /// ⚠️ <b>All four are declared nullable on the command, and that nullability is what makes the
    /// screen work rather than a tolerance for sloppy payloads.</b> The proxy generator emits each
    /// property's <c>PropertyDescriptor(…, isOptional)</c> straight off the C# nullability, and
    /// <c>CommandForm</c> derives whether Save is enabled from the same required-property check. Were
    /// these non-nullable, the framework would refuse a payload that omitted any of them and the form
    /// would grey Save out until a parent had typed in all four boxes — turning a set of optional aids
    /// into four compulsory ones, which is the exact inversion this feature must not make. The
    /// correction is the one <c>Household/Members/SetPin</c> already carries, for the same reason.
    /// </para>
    /// </remarks>
    public ChoreDescribed Handle() =>
        new(
            FirstMove ?? Chores.FirstMove.NotSet,
            [.. Steps ?? []],
            DoneLooksLike ?? Chores.DoneLooksLike.NotSet,
            WhyItMatters ?? Chores.WhyItMatters.NotSet);
}

/// <summary>
/// Validates that there is a live chore to describe, and that the description helps rather than piles up.
/// </summary>
public class DescribeValidator : CommandValidator<Describe>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="DescribeValidator"/> class.
    /// </summary>
    /// <param name="chore">The chore, injected by event source id.</param>
    /// <remarks>
    /// The read model is taken as a constructor parameter and is non-nullable on purpose: a command
    /// naming a chore that was never defined resolves to nothing and is refused as a validation
    /// failure, rather than opening a fresh stream whose only event is a description — which would
    /// materialize a nameless chore into the catalogue that nobody could explain or remove.
    /// </remarks>
    public DescribeValidator(ChoreDefinition chore)
    {
        // A retired chore will never appear on anybody's board again, so describing one is work that
        // cannot be read. Refused with a reason rather than accepted and lost, the same courtesy
        // Routines/AddStep pays a retired routine.
        RuleFor(command => command)
            .Must(_ => !chore.IsRetired)
            .WithMessage(_ => ChoresMessages.Describe_ChoreMustBeOnTheBoard);

        // These rules select the whole command and null-check inside Must, rather than the more
        // readable RuleFor(c => c.Steps.Count()). A payload that omits the field leaves the property
        // null and the selector would dereference it before any rule runs, throwing out of the
        // validator instead of producing the validation error the caller should have received. Every
        // field here is optional, so the omitted case is the ordinary one rather than an edge.
        RuleFor(command => command)
            .Must(command => (command.Steps?.Count() ?? 0) <= ChoreSteps.Most)
            .WithMessage(_ => LocalizedMessage.With(ChoresMessages.Describe_TooManySteps, ChoreSteps.Most));

        // A blank line in the middle of a list is a step that says nothing, and on a card it reads as
        // a step somebody forgot to write rather than as one that is not there.
        RuleFor(command => command)
            .Must(command => command.Steps?.All(step => !string.IsNullOrWhiteSpace(step?.Value)) ?? true)
            .WithMessage(_ => ChoresMessages.Describe_StepCannotBeBlank);

        // Enforced here rather than in a ConceptValidator<StepText>, and the difference is whether it
        // runs at all: a concept validator fires on a concept sitting on a command as a property, and
        // this one only ever arrives inside a collection. See StepText for the full note.
        RuleFor(command => command)
            .Must(command =>
                command.Steps?.All(step => (step?.Value.Length ?? 0) <= StepText.MaximumLength) ?? true)
            .WithMessage(_ => LocalizedMessage.With(ChoresMessages.Describe_StepTooLong, StepText.MaximumLength));
    }
}

/// <summary>
/// Emitted when the household says how a chore goes.
/// </summary>
/// <remarks>
/// Carries all four descriptions every time, so the chore's description is a read rather than a fold
/// and the four can never end up describing two different decisions. The event log holds why the
/// description is what it is; the read model holds what it currently says.
/// <para>
/// <b>The design brief calls this <c>ChoreStepsDescribed</c>, and the name changed deliberately.</b>
/// Steps are one of four things it carries, and an event name has to stand alone forever — a future
/// reader grepping for where a chore's reason is set must not have to know that it travels inside
/// something called <i>steps described</i>.
/// </para>
/// <para>
/// It carries no <c>ChoreId</c>, though the brief's sketch does. The stream is the id, and a copy in
/// the payload is a second answer that can disagree with the first.
/// </para>
/// <para>
/// <b>None of this is copied onto <c>ChoreCompleted</c>, and that is the opposite of what the
/// re-pricing rule asks for elsewhere.</b> A completion copies the title, kind, reward and level as
/// they stood that day because those are what a member was <i>told she had earned</i>, and re-pricing a
/// chore next month must not rewrite last Tuesday. Nothing here was ever promised to anybody: a step is
/// a suggestion about order, a reason is an explanation, and re-describing a chore changes no money, no
/// experience and no level, so there is no past statement a later description could falsify. Copying
/// them would also do positive harm — a permanent per-completion snapshot of the steps is a
/// partial-completion record arriving by the back door, which is the one shape §5.2 rules out.
/// </para>
/// </remarks>
/// <param name="FirstMove">The one physical action that starts the chore, or the unset sentinel.</param>
/// <param name="Steps">The order it goes in, in the order it was written. Empty is the normal case.</param>
/// <param name="DoneLooksLike">What the finished state looks like, or the unset sentinel.</param>
/// <param name="WhyItMatters">Why the chore exists, or the unset sentinel.</param>
[EventType]
public record ChoreDescribed(
    FirstMove FirstMove,
    IEnumerable<StepText> Steps,
    DoneLooksLike DoneLooksLike,
    WhyItMatters WhyItMatters);

/// <summary>
/// How a chore goes, as the household currently describes it.
/// </summary>
/// <remarks>
/// Keyed on the chore and created by <see cref="ChoreDescribed"/>, so a chore nobody has described has
/// no document at all — and that absence is the honest representation of "nothing has been said about
/// this one". It is also what keeps every property here non-nullable: the creating event writes all
/// four, every time, so there is no property a sink can leave untouched and no normalising accessor to
/// forget.
/// <para>
/// ⚠️ <b>There is deliberately nothing here about <i>doing</i> the chore.</b> No tick, no progress, no
/// count of steps finished, no "described on" date and no flag saying whether a chore has a description
/// — that last one is a completeness score for a parent, and the ones before it are a partial-completion
/// surface. Step ticks live in the browser for the length of a session and are then gone; there is no
/// command to record one and no event to replay. That is the feature.
/// </para>
/// <para>
/// <b>Whole-record replacement through <c>[FromEvent]</c>, not a children collection.</b> Nothing
/// addresses a single step — there is no step id to move, remove or tick — so the steps are description
/// attached to a chore rather than identified children with lives of their own, and the whole list is
/// rewritten every time. A <c>[ChildrenFrom]</c> collection would need a per-step event naming that
/// step, which is the shape <c>Routines</c> needs and this deliberately does not.
/// </para>
/// </remarks>
/// <param name="Id">The chore this describes.</param>
/// <param name="FirstMove">The one physical action that starts it, or the unset sentinel.</param>
/// <param name="Steps">The order it goes in, in the order it was written.</param>
/// <param name="DoneLooksLike">What the finished state looks like, or the unset sentinel.</param>
/// <param name="WhyItMatters">Why the chore exists, or the unset sentinel.</param>
[ReadModel]
[FromEvent<ChoreDescribed>]
public record ChoreDescription(
    ChoreId Id,
    FirstMove FirstMove,
    IEnumerable<StepText> Steps,
    DoneLooksLike DoneLooksLike,
    WhyItMatters WhyItMatters)
{
    /// <summary>
    /// Whether anything at all has been said about this chore.
    /// </summary>
    /// <returns>True when at least one of the four fields carries something.</returns>
    /// <remarks>
    /// Computed rather than stored, and it answers a question about one chore in front of one reader —
    /// "is there anything to open here". It is not a measure of how thoroughly a household has
    /// described its chores, and there is no query that would let it become one.
    /// </remarks>
    public bool SaysAnything() =>
        FirstMove != Chores.FirstMove.NotSet ||
        DoneLooksLike != Chores.DoneLooksLike.NotSet ||
        WhyItMatters != Chores.WhyItMatters.NotSet ||
        Steps.Any();

    /// <summary>
    /// How every chore the household has described currently reads.
    /// </summary>
    /// <param name="collection">The description collection.</param>
    /// <returns>An observable of every description.</returns>
    /// <remarks>
    /// Observable and read whole, the same shape as <c>ChoreDefinition.AllChores</c> and for the same
    /// reason: the screen that edits these is the screen that lists chores, and it repaints off the
    /// change stream rather than off a refetch somebody has to remember to trigger.
    /// <para>
    /// It also has to be read <i>before</i> the form opens rather than after, because the command
    /// replaces all four fields at once — a form that opened empty would silently clear the steps of
    /// anybody who came back only to reword the reason.
    /// </para>
    /// <para>
    /// Anyone in the household can read it. A description is help addressed to whoever is doing the
    /// work; it carries no credential, no balance and no record of anything anybody did or did not do.
    /// </para>
    /// </remarks>
    [Roles(nameof(MemberRole.Child), nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
    public static ISubject<IEnumerable<ChoreDescription>> AllDescriptions(
        IMongoCollection<ChoreDescription> collection) =>
        collection.Observe();
}
