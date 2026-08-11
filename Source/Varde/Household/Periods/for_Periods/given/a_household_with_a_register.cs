#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.given;

// Real dates rather than offsets from a notional today, because these rules are about a calendar a
// parent typed into a form. Påske 2026 falls on 5. april, so «Påske» below is the week a Norwegian
// school actually closes, and a trip declared inside it is the ordinary overlap rather than an
// exotic one.
//
// The two builders are named for what the household is doing rather than for the PeriodKind member,
// so a spec reads as a sentence about the house: AtHome is a Ferie, Away is a Borte.
public abstract class a_household_with_a_register : Specification
{
    // Every period is minted with an id of its own. Nothing else tells two entries apart — a
    // household can declare «Hytta» twice in one year over different dates.
    protected static DeclaredPeriod AtHome(string name, DateOnly from, DateOnly until) =>
        new(PeriodId.New(), name, PeriodKind.Ferie, from, until);

    protected static DeclaredPeriod Away(string name, DateOnly from, DateOnly until) =>
        new(PeriodId.New(), name, PeriodKind.Borte, from, until);

    // Named for what the read model holds rather than Register, which is the namespace it lives in.
    protected static HouseholdPeriods Standing(params DeclaredPeriod[] periods) =>
        new(HouseholdPeriods.Stream.Value, periods);
}
#endif
