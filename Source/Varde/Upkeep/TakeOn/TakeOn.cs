using Varde.Identity;

namespace Varde.Upkeep.TakeOn;

/// <summary>
/// Starts looking after something that wants seeing to every few months.
/// </summary>
/// <param name="Title">What it is called — "Bytte batteri i røykvarsleren".</param>
/// <param name="Cadence">Roughly how often it wants doing, in whole months.</param>
/// <param name="LastSeenOn">When it was last done, as far as anyone remembers, or nothing.</param>
/// <remarks>
/// <b>This is not a chore, and the distinction is the reason the module exists.</b> A chore is
/// offered to a person on a day and answers <i>what is there to do today</i>. An upkeep item is a
/// fact about an object and answers <i>what has this house not had done in a while</i> — it is on
/// nobody's board, assigned to nobody, and worth nothing.
/// <para>
/// <b>It carries no money and no experience, and it is neither a Plikt nor an Oppdrag.</b> The
/// sorting test — could the household have paid an outsider to do it — genuinely splits this set:
/// servicing the bike passes it and checking the smoke alarm does not. It is not the test that
/// settles the question here. Paying requires a payee, and <see cref="SeeTo.UpkeepSeenTo"/>
/// deliberately records no member id at all, so there is nobody to pay. Giving upkeep a price would
/// mean recording who did it, and a model that records who did it can be asked who does the most and
/// who never does any — which is the comparison between members that this app refuses everywhere
/// else. The absence of money is what keeps that question unaskable.
/// </para>
/// <para>
/// Nothing is lost by it. If servicing the bike really is worth kroner, a parent defines it as an
/// Oppdrag in <c>Chores</c>, where money already lives and is already enforced twice. Upkeep says
/// <i>it is time</i>; Chores prices the work. Two mechanisms, one each, and no second place where the
/// plikt/oppdrag rule has to be re-stated and kept in step.
/// </para>
/// <para>
/// Parents take things on, as they define chores and routines — authority rather than age. Every
/// command in this module is parent-and-administrator, and that is deliberate rather than
/// conservative: a role declared on a command with no control a person of that role can reach is this
/// project's signature defect. A child tick here would be a job that pays nothing, appears on no
/// board and gives no experience, which is a worse offer than no offer.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record TakeOn(UpkeepTitle Title, Cadence Cadence, SeenOn LastSeenOn)
{
    /// <summary>
    /// Opens the thing's own stream.
    /// </summary>
    /// <returns>The new upkeep id and the fact that the household took it on.</returns>
    /// <remarks>
    /// "Nobody remembers" is the ordinary case — a household starts looking after the smoke alarm
    /// long after it was installed — and it arrives as <see cref="SeenOn.Never"/> rather than as a
    /// missing field, exactly as <c>Planning/Tasks/Add</c> is handed <c>DueDate.NotSet</c>. That is
    /// not a caller convention this handler could relax: Arc requires every non-nullable concept on a
    /// command payload, so an omitted field is refused with a generic "the value is required" before
    /// any rule here runs. A null-coalesce to the sentinel in this method would therefore be
    /// unreachable code implying a second way in that does not exist.
    /// </remarks>
    public (UpkeepId, UpkeepTakenOn) Handle() =>
        (UpkeepId.New(), new UpkeepTakenOn(Title, Cadence, LastSeenOn));
}

/// <summary>
/// Validates something the household is taking on.
/// </summary>
public class TakeOnValidator : CommandValidator<TakeOn>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="TakeOnValidator"/> class.
    /// </summary>
    /// <param name="clock">Supplies today's date in the household's time zone.</param>
    /// <remarks>
    /// The title's length and the cadence's range are settled by their concept validators rather than
    /// restated here. What is left is the pair of rules those cannot see.
    /// </remarks>
    public TakeOnValidator(IHouseholdClock clock)
    {
        // Selects the whole command and null-checks inside Must, rather than the more readable
        // RuleFor(c => c.Cadence.Value). A payload that omits the field leaves the concept null, and
        // the selector would dereference it — directly, or through the implicit conversion to int —
        // throwing out of the validator instead of producing the validation error the caller should
        // have received. The concept validator cannot cover this: it never runs on a null.
        RuleFor(command => command)
            .Must(command => command.Cadence?.IsSet == true)
            .WithMessage(_ => UpkeepMessages.TakeOn_CadenceMustBeChosen);

        // A last-doing in the future is the one way this module could be made to hold a date that has
        // not happened, and a future date is a deadline however it got there. Refused at the door so
        // nothing downstream ever has to ask whether the date it is rendering is in the past.
        RuleFor(command => command)
            .Must(command => command.LastSeenOn?.IsSet != true || command.LastSeenOn.Value <= clock.Today())
            .WithMessage(_ => UpkeepMessages.TakeOn_LastSeenOnCannotBeInTheFuture);
    }
}

/// <summary>
/// Emitted when the household starts looking after something.
/// </summary>
/// <param name="Title">What it is called.</param>
/// <param name="Cadence">Roughly how often it wants seeing to, in whole months.</param>
/// <param name="LastSeenOn">When it was last done, or the never sentinel.</param>
/// <remarks>
/// Carries no member id. Taking something on is a decision the household made about an object, and
/// recording which parent typed it would be the first half of a record of who looks after what.
/// </remarks>
[EventType]
public record UpkeepTakenOn(UpkeepTitle Title, Cadence Cadence, SeenOn LastSeenOn);
