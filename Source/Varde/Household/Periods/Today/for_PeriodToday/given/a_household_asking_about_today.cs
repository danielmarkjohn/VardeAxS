#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.Today.for_PeriodToday.given;

// The register is handed over rather than projected, because what these specs are about is the
// composition at the query edge: the fold that builds the register has its own specs, and the
// resolution it feeds has its own under for_Periods. What is left here — and it is the whole reason
// this query exists — is that a browser is told what the period *does*, never what kind it is.
public abstract class a_household_asking_about_today : Specification
{
    protected readonly IReadModels ReadModels = Substitute.For<IReadModels>();
    protected readonly DateOnly Today = new(2026, 4, 2);

    protected void Holding(params DeclaredPeriod[] periods) =>
        ReadModels.GetInstanceById<HouseholdPeriods>(HouseholdPeriods.Stream.Value)
            .Returns(new HouseholdPeriods(HouseholdPeriods.Stream.Value, periods));

    protected static DeclaredPeriod AtHome(string name, DateOnly from, DateOnly until) =>
        new(PeriodId.New(), name, PeriodKind.Ferie, from, until);

    protected static DeclaredPeriod Away(string name, DateOnly from, DateOnly until) =>
        new(PeriodId.New(), name, PeriodKind.Borte, from, until);
}
#endif
