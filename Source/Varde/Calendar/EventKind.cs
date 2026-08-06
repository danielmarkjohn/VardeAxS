namespace Varde.Calendar;

/// <summary>
/// What sort of thing a calendar entry is.
/// </summary>
/// <remarks>
/// A closed list, and short on purpose. The kind exists to drive a colour, an icon and a default
/// reminder — it is not a taxonomy, and it carries no behaviour anywhere in the module beyond that.
/// A free-text category would be one more field to type, and manual entry is the documented failure
/// point of every family calendar that has ever been abandoned.
/// <para>
/// It is a plain enum rather than a <c>[Flags]</c> mask, unlike <see cref="Chores.Weekdays"/> and
/// <c>MainIngredient</c>: a thing is one kind of thing. "Bursdagsselskap" is a birthday, not a
/// birthday-and-an-activity, and letting it be both would leave every rendering surface picking a
/// winner.
/// </para>
/// </remarks>
public enum EventKind
{
    /// <summary>Unset — never valid on an entry that exists.</summary>
    None = 0,

    /// <summary>
    /// Somewhere somebody has to be at a time: the dentist, the hairdresser, a parent meeting.
    /// The default, and the kind the household books rather than chooses.
    /// </summary>
    Appointment = 1,

    /// <summary>
    /// School and barnehage: planleggingsdag, foreldremøte, skoleavslutning, SFO closing early.
    /// Separated from <see cref="Appointment"/> because it is the one kind that arrives from
    /// outside the household on somebody else's schedule, and is therefore the one worth surfacing
    /// even when nobody in the family has to attend.
    /// </summary>
    School = 2,

    /// <summary>
    /// The recurring commitments: fotballtrening, korps, svømming. The kind most likely to carry a
    /// <see cref="Recurrence"/>, and the reason recurrence exists at all.
    /// </summary>
    Activity = 3,

    /// <summary>
    /// A birthday. Its own kind rather than an all-day appointment because it is the one entry that
    /// repeats yearly, is never cancelled, and wants a different colour from anything you have to
    /// drive to.
    /// </summary>
    Birthday = 4,

    /// <summary>
    /// A red day or a school holiday — a day the household's ordinary rhythm does not apply to.
    /// </summary>
    Holiday = 5,

    /// <summary>
    /// Somebody is away, or everybody is: hytta, a work trip, a week in Hemsedal. Spans days, and
    /// is the kind that explains why nothing else got planned.
    /// </summary>
    Trip = 6,

    /// <summary>
    /// A thing to remember on a day rather than a thing to attend at a time: "søknadsfrist SFO",
    /// "levere flaskene". Deliberately here and not in the Planning module — a reminder pinned to a
    /// date wants to be seen next to the day it belongs to, whereas a household task wants to be
    /// seen on the board until somebody does it.
    /// </summary>
    Reminder = 7,
}
