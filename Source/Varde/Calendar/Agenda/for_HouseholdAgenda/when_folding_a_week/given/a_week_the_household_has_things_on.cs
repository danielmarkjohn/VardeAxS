#if DEBUG
using Varde.Calendar.Events.Detail;
using Varde.Calendar.given;
using Varde.Kitchen;
using Varde.Planning;

namespace Varde.Calendar.Agenda.for_HouseholdAgenda.when_folding_a_week.given;

public abstract class a_week_the_household_has_things_on : Specification
{
    protected static readonly DateOnly Monday = new(2026, 3, 2);
    protected static readonly DateOnly Sunday = new(2026, 3, 8);
    protected static readonly DateOnly Tuesday = new(2026, 3, 3);

    protected HouseholdAgenda Agenda = null!;

    /// <summary>
    /// The calendar entries the week carries.
    /// </summary>
    /// <returns>The entries, for the caller to expand.</returns>
    protected static CalendarEventDetail[] WhatIsOn() =>
        [
            AnEvent.Called("Tannlege Emily", Tuesday, startsAt: TimeOfDay.At(14, 30), location: "Storgata"),
            AnEvent.Called("Planleggingsdag", new DateOnly(2026, 3, 5), kind: EventKind.School),
        ];

    /// <summary>
    /// A dinner planned for a day.
    /// </summary>
    /// <param name="on">The day.</param>
    /// <param name="name">What the household calls it.</param>
    /// <returns>The planned meal.</returns>
    protected static AgendaMeal Dinner(DateOnly on, string name) =>
        new(on, DishId.New(), name, DishKind.Dinner, PlanId.New());

    /// <summary>
    /// A task wanted by a day.
    /// </summary>
    /// <param name="due">The day it is wanted by.</param>
    /// <param name="title">What needs doing.</param>
    /// <returns>The task, with overdue left for the fold to work out.</returns>
    /// <remarks>
    /// Named <c>WantedBy</c> rather than the obvious <c>Task</c>, which would shadow
    /// <see cref="System.Threading.Tasks.Task"/> for every spec below that declares an
    /// <c>async Task Because()</c>.
    /// </remarks>
    protected static AgendaTask WantedBy(DateOnly due, string title) =>
        new(due, HouseholdTaskId.New(), title, Note.None, MemberId.NotSet, false);
}
#endif
