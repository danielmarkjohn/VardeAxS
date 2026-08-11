#if DEBUG
using Varde.Calendar.Events.Detail;
using Varde.Calendar.given;
using Varde.Household.Periods;
using Varde.Household.Periods.Declare;
using Varde.Household.Periods.Register;
using Varde.Kitchen;

namespace Varde.Calendar.Tomorrow.for_HouseholdTomorrow.when_assembling_tomorrow.given;

public abstract class a_household_with_something_on_tomorrow : Specification
{
    /// <summary>The day the household is standing in when it asks.</summary>
    protected static readonly DateOnly Today = new(2026, 3, 2);

    /// <summary>The day it is asking about. A Tuesday.</summary>
    protected static readonly DateOnly Tomorrow = new(2026, 3, 3);

    /// <summary>The day after that, which nothing on this surface may ever reach.</summary>
    protected static readonly DateOnly TheDayAfter = new(2026, 3, 4);

    protected HouseholdTomorrow Result = null!;

    /// <summary>
    /// The calendar entries the household holds, spread over three days.
    /// </summary>
    /// <returns>The entries, for the caller to expand onto a day.</returns>
    /// <remarks>
    /// Deliberately more than tomorrow's: the whole question this surface answers is which of the
    /// household's entries land on one particular day, and a fixture holding only that day's could
    /// not tell a working filter from a missing one.
    /// </remarks>
    protected static CalendarEventDetail[] WhatIsOn() =>
        [
            AnEvent.Called("Svømming", Tomorrow, startsAt: TimeOfDay.At(17, 0), location: "Badet"),
            AnEvent.Called("Planleggingsdag", Tomorrow, kind: EventKind.School),
            AnEvent.Called("Tannlege", Today, startsAt: TimeOfDay.At(9, 0)),
            AnEvent.Called("Fotball", TheDayAfter, startsAt: TimeOfDay.At(18, 0)),
        ];

    /// <summary>
    /// A dish planned for a day, as this surface carries it.
    /// </summary>
    /// <param name="name">What the household calls it.</param>
    /// <param name="kind">Whether it is a dinner, baking, a drink or a procedure.</param>
    /// <returns>The meal.</returns>
    protected static TomorrowMeal Dish(string name, DishKind kind = DishKind.Dinner) =>
        new(DishId.New(), name, kind);

    /// <summary>
    /// A period the household has announced about itself.
    /// </summary>
    /// <param name="name">The household's own word for it.</param>
    /// <param name="kind">What it does to the board and to the routines.</param>
    /// <returns>The declared period, covering tomorrow.</returns>
    protected static DeclaredPeriod Announced(string name, PeriodKind kind) =>
        new(PeriodId.New(), name, kind, Tomorrow, Tomorrow);
}
#endif
