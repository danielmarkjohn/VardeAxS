using Varde.Chores.Catalog;
using Varde.Chores.Define;
using Varde.Progression;

namespace Varde.Chores.Amend;

/// <summary>
/// Restates a chore's terms — what it is called, what it pays, when it is expected and whose it is.
/// </summary>
/// <remarks>
/// <b>The model, stated before the code.</b> Module <c>Chores</c>, no feature level, slice
/// <c>Amend</c>, and a <b>state change</b>. The fact is that the household has restated a chore's
/// terms, and it lands on the <b>chore's own stream</b> — <c>Chores/Define</c> opens that stream and
/// <c>Chores/Retire</c> closes it, and <c>ChoreId</c> has said since it was written that the chore's
/// stream holds what the chore is: <i>defined, re-priced, retired</i>. One read model changes,
/// <see cref="ChoreDefinition"/>, and it changes declaratively through <c>SetFrom</c>. No new read
/// model, no new concept.
/// <para>
/// <b>Why the slice exists at all.</b> Authoring was one-way: five commands, none of which could
/// change a term, so re-pricing a chore meant retiring it and defining a new one with a fresh
/// <c>ChoreId</c> — which severs every completion already recorded against it from the chore they
/// were recorded against. The cost lands on the one person the product can least afford to tax. A
/// parent hand-authors the whole reward ladder, and a ladder that cannot be adjusted without
/// orphaning its own history is a ladder that gets adjusted once.
/// </para>
/// <para>
/// <b>⚠ What an amendment does to history is nothing, and that is the load-bearing property of this
/// slice rather than a happy consequence.</b> <c>ChoreCompleted</c> copies the title, kind, reward
/// and level as they stood that day, and it is appended to the <i>member's</i> stream.
/// <c>MemberStanding.TotalEarned</c> is <c>AddFrom&lt;ChoreCompleted&gt;</c> on that stream, and so
/// is every other total a member is ever shown. Nothing this command appends is on a member's stream
/// and no projection of a member's stream subscribes to <see cref="ChoreAmended"/>, so a re-price
/// cannot reach a past completion by any path — not by rewriting one, and not by causing one to be
/// re-read at the new price. Re-pricing "Vaske bilen" from 10 kr to 20 kr next month leaves last
/// Tuesday's 10 kr exactly where it was, and leaves the parent owing exactly what the app promised.
/// <c>Chores/Amend/for_MemberStanding/</c> is the spec that pins it, and it is deliberately written
/// as a projection spec rather than a command spec so that it goes red if anybody ever teaches a
/// member-facing read model to listen to this event.
/// </para>
/// <para>
/// <b>What is amendable, and what is not.</b> Seven of <c>ChoreDefined</c>'s eight properties are
/// here; the eighth is deliberately absent.
/// </para>
/// <list type="bullet">
/// <item><description>
/// <b>Title — yes.</b> The purest case. A rename changes what tomorrow's board says and nothing
/// about yesterday, because a completion carries the title it was done under.
/// </description></item>
/// <item><description>
/// <b>Reward — yes.</b> The reason the slice was asked for. A household's sense of what a job is
/// worth moves with the child's age and with what else is on the ladder, and the alternative today
/// is a new chore id.
/// </description></item>
/// <item><description>
/// <b>Experience — yes</b>, for the same reasons, and it decreases nothing: experience already
/// earned sits on <c>MemberStanding</c> as a total of what past completions awarded. Lowering what a
/// chore is worth from tomorrow takes nothing off anybody, which is what keeps this inside the
/// no-deduction rule rather than an exception to it.
/// </description></item>
/// <item><description>
/// <b>Weekdays — yes.</b> The change a household makes most often and the one with the least
/// consequence: a term starts, football moves, the chore moves with it.
/// </description></item>
/// <item><description>
/// <b>Unlock level — yes.</b> A level gates availability and never a price, so moving it changes
/// only whose board the chore appears on tomorrow. <c>ChoreCompleted.LevelAtCompletion</c> is the
/// <i>member's</i> level at the time, not the chore's, so nothing historical moves with it.
/// </description></item>
/// <item><description>
/// <b>Assignee and shared work — yes.</b> Children grow and jobs change hands, and shared work is
/// the subtlest field on the definition form — <c>ChoreDefined</c> explains at length why it has to
/// be asked rather than inferred, which makes it precisely the field a parent gets wrong first.
/// A field that is easy to get wrong and impossible to correct is the worst combination available.
/// </description></item>
/// <item><description>
/// <b>⚠ Kind — no, and it is not a property on this command at all.</b> Not a property validated to
/// be unchanged: a property that exists is one caller away from being used. Two reasons, and the
/// second is the deciding one. First, the domain says the plikt/oppdrag boundary is enforced twice
/// on purpose, and the payment-time check in <c>UnlockLadder.RewardFor</c> names <i>"a chore whose
/// kind was changed afterwards"</i> as the case it defends against — an amendment that could change
/// the kind would walk straight into the one hazard that check was written for. Second, and more
/// fundamentally: the plikt/oppdrag sorting test asks whether the household could plausibly have
/// paid an outsider to do the <i>job</i>. That is a judgement about what the work is, not about what
/// its terms are. A plikt that becomes an oppdrag is not the same chore re-priced, it is the
/// household deciding that making your own bed is now paid work — and a completion history under one
/// id would then read "Re sengen, Plikt, 0 kr" beside "Re sengen, Oppdrag, 10 kr", which is
/// <i>"hva får jeg for det?"</i> made concrete in a child's own log. Retire and redefine is the
/// honest operation for a kind change, because it genuinely is a different chore.
/// </description></item>
/// </list>
/// <para>
/// Also absent: the description, which <c>Chores/Describe</c> already owns and revises — two commands
/// writing one read model is a merge conflict waiting for a slow network — and the retired flag,
/// which <c>Chores/Retire</c> owns.
/// </para>
/// <para>
/// <b>What is deliberately not modelled.</b> No amendment history: no change-log read model, no
/// "amended on", no "amended by", no reason field. The event log holds every amendment in order and
/// that is where a household's memory of them belongs; a queryable surface over it is a record of
/// which parent kept changing their mind, which is a thing this app has no business showing anybody.
/// No per-field delta event either — the terms are authored on one screen and submitted as a set, so
/// one event carrying all seven keeps the current terms a read rather than a fold, exactly as
/// <c>ChoreDescribed</c> does with its four.
/// </para>
/// <para>
/// <b>And no duplicate command, which was considered here and belongs on the other side of the
/// wire.</b> Duplicating a chore appends nothing new: it is <c>Chores/Define</c> called with another
/// chore's values already in the boxes, which is a fact about a form rather than a fact about the
/// household. A command would also have to answer a question the household has no opinion on —
/// whether the copy inherits the original's description, where copying it makes a later re-describe
/// of the original silently diverge and not copying it makes the duplicate worse than useless on the
/// one chore that needed explaining. ⚠ <i>The affordance is not built yet.</i> It is a prefill on the
/// definition dialog when somebody wants it; nothing in the backend has to change for it, and that
/// is the point of recording the decision here.
/// </para>
/// </remarks>
/// <param name="ChoreId">The chore whose terms are being restated.</param>
/// <param name="Title">What the chore is called on the board from now on.</param>
/// <param name="UnlocksAt">The level a member must reach before it is available to them.</param>
/// <param name="Reward">What it pays from now on. Must be nothing while it is a Plikt.</param>
/// <param name="Experience">What it gives in experience from now on.</param>
/// <param name="Schedule">The days it is expected on from now on.</param>
/// <param name="AssignedTo">
/// The member responsible, or <see cref="MemberId.NotSet"/> to leave it open to anyone.
/// </param>
/// <param name="IsSharedWork">
/// Whether this is one job for the household rather than a job each member owes separately.
/// </param>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Amend(
    ChoreId ChoreId,
    ChoreTitle Title,
    Level UnlocksAt,
    RewardAmount Reward,
    ExperiencePoints Experience,
    Weekdays Schedule,
    MemberId AssignedTo,
    bool IsSharedWork) : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this amendment is appended to.
    /// </summary>
    /// <returns>The chore's event source id.</returns>
    /// <remarks>
    /// The command carries two id-shaped properties — the chore and the member it is assigned to — so
    /// the choice has to be stated rather than inferred. It is the chore's: an amendment is a fact
    /// about the chore, and <see cref="AssignedTo"/> is one of the terms being restated rather than
    /// anything about who is acting.
    /// <para>
    /// ⚠ Keying it on the member would be the defect this whole slice exists to avoid, and it would
    /// be a quiet one. The amendment would land on a member's stream, beside their completions, where
    /// a projection reading that stream could pick it up — and the read models that read a member's
    /// stream are the ones holding money.
    /// </para>
    /// </remarks>
    public EventSourceId GetEventSourceId() => ChoreId;

    /// <summary>
    /// Records the new terms on the chore's stream.
    /// </summary>
    /// <param name="chore">The chore as it stands, injected by event source id.</param>
    /// <returns>The amendment event.</returns>
    /// <remarks>
    /// The kind comes off the stored definition rather than off the command, because the command does
    /// not carry one and must not. That makes this the second place the plikt/oppdrag rule is applied
    /// to an amendment: <see cref="AmendValidator"/> refuses a Plikt carrying a reward so the parent
    /// is told why, and <c>UnlockLadder.RewardFor</c> zeroes it again here so the recorded terms are
    /// right regardless. Same pairing, same reasoning and the same two lines as
    /// <c>Chores/Define</c> — the definition-time check is the courtesy, the write-time check is the
    /// invariant, and neither may be removed on the grounds that the other covers it.
    /// </remarks>
    public ChoreAmended Handle(ChoreDefinition chore) =>
        new(
            Title,
            UnlocksAt,
            UnlockLadder.RewardFor(chore.Kind, Reward),
            Experience,
            Schedule,
            AssignedTo,
            IsSharedWork);
}

/// <summary>
/// Validates that there is a live chore to amend, and that the new terms are terms the board can hold.
/// </summary>
public class AmendValidator : CommandValidator<Amend>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="AmendValidator"/> class.
    /// </summary>
    /// <param name="chore">The chore as it stands, injected by event source id.</param>
    /// <remarks>
    /// The read model is a constructor parameter and non-nullable on purpose, the same shape
    /// <c>DescribeValidator</c> takes and for the same reason: a command naming a chore that was
    /// never defined resolves to nothing and is refused as a validation failure, rather than opening
    /// a fresh stream whose only event is an amendment — which would materialize a chore into the
    /// catalogue that nobody ever defined.
    /// <para>
    /// <b>There is no ownership rule here even though the command names a member</b>, and the absence
    /// is deliberate rather than an oversight of the rule that pairs <c>[Roles]</c> with a
    /// <c>session.Is(...)</c> check. That pairing is for a member acting <i>on</i> another member — a
    /// child completing a sibling's chore. <see cref="Amend.AssignedTo"/> is not an actor: it is one
    /// of the terms being authored, exactly as it is on <c>Chores/Define</c>, which carries no
    /// session rule for the same reason. Only a parent may reach this command at all, and a parent
    /// assigning a chore to a child is the ordinary use of it rather than an escalation.
    /// </para>
    /// </remarks>
    public AmendValidator(ChoreDefinition chore)
    {
        // A retired chore will never appear on anybody's board again, so re-pricing one changes
        // nothing a person can see. Refused with a reason rather than accepted and lost, the same
        // courtesy Chores/Describe pays a retired chore — and the parent who meant to bring it back
        // is told that retirement, not the price, is what is in their way.
        RuleFor(command => command)
            .Must(_ => !chore.IsRetired)
            .WithMessage(_ => ChoresMessages.Amend_ChoreMustBeOnTheBoard);

        RuleFor(command => command.Schedule)
            .NotEqual(Weekdays.None)
            .WithMessage(_ => ChoresMessages.Amend_ScheduleMustHaveADay);

        // These rules select the whole command and null-check inside Must, rather than the more
        // readable RuleFor(c => c.Reward.Value). A payload that omits the field leaves the concept
        // null, and the selector would dereference it — directly, or through the concept's implicit
        // conversion to int — throwing out of the validator instead of producing the validation
        // error the caller should have received.
        RuleFor(command => command)
            .Must(command => command.Reward?.Value <= DefineValidator.MaximumReward)
            .WithMessage(_ => LocalizedMessage.With(
                ChoresMessages.Amend_RewardTooHigh,
                DefineValidator.MaximumReward));

        RuleFor(command => command)
            .Must(command => command.Experience?.Value > 0)
            .WithMessage(_ => ChoresMessages.Amend_ExperienceMustBeEarned);

        // The plikt/oppdrag boundary, read off the stored definition rather than off the payload —
        // the command carries no kind, because kind is not amendable. See the remarks on Amend for
        // why a chore that changes kind is a different chore.
        RuleFor(command => command)
            .Must(command => chore.Kind != ChoreKind.Plikt || command.Reward?.Value == 0)
            .WithMessage(_ => ChoresMessages.Amend_PliktCannotPay);

        RuleFor(command => command)
            .Must(command => command.UnlocksAt?.Value >= Level.Start.Value)
            .WithMessage(_ => ChoresMessages.Amend_UnlocksAtMustBeLevelOneOrLater);
    }
}

/// <summary>
/// Emitted when the household restates what a chore is worth, when it is expected, and whose it is.
/// </summary>
/// <remarks>
/// Carries all seven amendable terms every time, so a chore's current terms stay a read rather than a
/// fold and two of them can never end up describing different decisions. The event log holds how the
/// terms got to be what they are; <see cref="ChoreDefinition"/> holds what they currently say.
/// <para>
/// <b>⚠ It carries no kind.</b> That absence is what makes the projection safe as well as the
/// command: <c>ChoreDefinition.Kind</c> has no <c>SetFrom</c> clause for this event, so there is no
/// mechanism by which an amendment can move a chore across the plikt/oppdrag boundary even if a
/// future caller found a way to put a kind on the command.
/// </para>
/// <para>
/// It carries no <c>ChoreId</c> either. The stream is the id, and a copy in the payload is a second
/// answer that can disagree with the first.
/// </para>
/// <para>
/// <b>None of this is copied onto <c>ChoreCompleted</c>, and nothing here reaches one.</b> A
/// completion snapshots the title, kind, reward and level as they stood that day precisely so that
/// this event cannot rewrite them. Amending a chore changes what the board offers tomorrow; it
/// changes no money anybody has already been told they earned, no experience already awarded and no
/// level already reached.
/// </para>
/// </remarks>
/// <param name="Title">What the chore is called on the board from now on.</param>
/// <param name="UnlocksAt">The level a member must reach before it is available.</param>
/// <param name="Reward">What it pays from now on. Always nothing for a duty.</param>
/// <param name="Experience">What it gives in experience from now on.</param>
/// <param name="Schedule">
/// The days it is expected on, as a weekday bit mask. Carried as a <c>ChoreSchedule</c> rather than
/// the <c>Weekdays</c> enum — see that type for why a flags enum cannot travel on an event.
/// </param>
/// <param name="AssignedTo">The member responsible, or the unset sentinel when open to anyone.</param>
/// <param name="IsSharedWork">
/// True when the household needs this done once a day by whoever gets to it, false when every member
/// owes it separately.
/// </param>
[EventType]
public record ChoreAmended(
    ChoreTitle Title,
    Level UnlocksAt,
    RewardAmount Reward,
    ExperiencePoints Experience,
    ChoreSchedule Schedule,
    MemberId AssignedTo,
    bool IsSharedWork);
