using Varde.Household.Periods.Register;
using Varde.Identity;

namespace Varde.Household.Periods.Declare;

/// <summary>
/// Announces that the household is living a different life for a stretch of days.
/// </summary>
/// <param name="Name">The household's own word for it — «Påske», «Hytta», «Besteforeldrene».</param>
/// <param name="Kind">Whether the house is merely off school, or empty.</param>
/// <param name="From">The first day it covers.</param>
/// <param name="Until">The last day it covers.</param>
/// <remarks>
/// <b>Why the app needs this at all.</b> The chore board decides what is due from a weekday mask and
/// nothing else, and <c>Anchor</c> has <i>etter skolen</i> as one of its seven cues. Norway's school
/// year has a nine-week sommerferie plus høstferie, vinterferie, jul and påske, so roughly a quarter
/// of the year is spent with the most-used surface in the app quietly describing a different life. A
/// child who reads <i>etter skolen</i> in July learns something worse than a wrong label: she learns
/// the board is not really about her.
/// <para>
/// A parent or an administrator. A period is a household announcement, and announcing one is an adult
/// act — the child never declares one and never dismisses one; she sees the banner.
/// </para>
/// <para>
/// A period entirely in the past is deliberately not refused. A household writing down last week's
/// hyttetur has done nothing wrong, and nothing at all follows from it: no board is recomputed
/// backwards, because a board is only ever computed for today.
/// </para>
/// <para>
/// There is no per-member period and there must not be one. <i>"Emily is at her grandparents"</i> is a
/// different thing, and modelling it produces a per-member absence record — which is an excuse note,
/// and an excuse note is a compliance surface with a kind face.
/// </para>
/// </remarks>
[Command]
[Roles(nameof(MemberRole.Parent), nameof(MemberRole.Administrator))]
public record Declare(PeriodName Name, PeriodKind Kind, DateOnly From, DateOnly Until)
    : ICanProvideEventSourceId
{
    /// <summary>
    /// Resolves the stream this announcement is appended to.
    /// </summary>
    /// <returns>The household stream.</returns>
    /// <remarks>
    /// A fixed key rather than an id, the shape every household-wide fact in this app uses. See
    /// <see cref="HouseholdPeriods.Stream"/>.
    /// </remarks>
    public EventSourceId GetEventSourceId() => HouseholdPeriods.Stream;

    /// <summary>
    /// Records the announcement.
    /// </summary>
    /// <returns>The declaration event.</returns>
    /// <remarks>
    /// The id is minted here rather than sent by the caller, because a period is not addressable
    /// until it exists — nothing outside the household stream has a name for it.
    /// </remarks>
    public HouseholdPeriodDeclared Handle() => new(PeriodId.New(), Name, Kind, From, Until);
}

/// <summary>
/// Validates that a declared period is a period.
/// </summary>
public class DeclareValidator : CommandValidator<Declare>
{
    /// <summary>
    /// Initializes a new instance of the <see cref="DeclareValidator"/> class.
    /// </summary>
    public DeclareValidator()
    {
        // An enum is not a reference, so selecting it directly is safe — unlike a concept, which a
        // missing payload field leaves null for the selector to dereference.
        RuleFor(command => command.Kind)
            .NotEqual(PeriodKind.None)
            .WithMessage(_ => HouseholdMessages.Declare_KindMustBeChosen);

        // Both dates are inclusive, so a single day is From == Until and is perfectly ordinary — a
        // planleggingsdag is one day off school. Only a genuinely reversed pair is refused.
        RuleFor(command => command)
            .Must(command => command.Until >= command.From)
            .WithMessage(_ => HouseholdMessages.Declare_UntilMustNotBeBeforeFrom);
    }
}

/// <summary>
/// Emitted when the household announces a stretch of days it is living differently.
/// </summary>
/// <remarks>
/// Carries the id it was given, because the household stream holds many of these at once and a
/// withdrawal has to name one. It carries no member and no wall-clock stamp: a period belongs to
/// nobody, and both of its dates are business dates a person chose rather than instants.
/// </remarks>
/// <param name="Id">The period.</param>
/// <param name="Name">The household's own word for it.</param>
/// <param name="Kind">What it does to the board and to the routines.</param>
/// <param name="From">The first day it covers.</param>
/// <param name="Until">The last day it covers.</param>
[EventType]
public record HouseholdPeriodDeclared(
    PeriodId Id,
    PeriodName Name,
    PeriodKind Kind,
    DateOnly From,
    DateOnly Until);
