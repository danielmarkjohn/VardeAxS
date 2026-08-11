#if DEBUG
using Varde.Household.Periods.Register;

namespace Varde.Household.Periods.for_Periods.when_resolving_which_period_the_household_is_living_in;

// Kind cannot separate these two, so the one that started later wins. It is the more specific
// announcement: romjulen declared inside a longer juleferie is the word the family is using that
// week, and the juleferie is still there underneath it.
//
// ⚠️ The two run to the same last day and «Juleferie» sorts before «Romjul», so the later
// tie-breaks would both pick the wrong one. That is deliberate — it is what leaves the descending
// sort on From as the only thing in the chain that can produce this answer.
public class and_two_holidays_of_the_same_kind_overlap : given.a_household_with_a_register
{
    HouseholdPeriods _register = null!;
    DeclaredPeriod? _inForce;

    void Establish() => _register = Standing(
        AtHome("Juleferie", new DateOnly(2026, 12, 19), new DateOnly(2027, 1, 3)),
        AtHome("Romjul", new DateOnly(2026, 12, 26), new DateOnly(2027, 1, 3)));

    void Because() => _inForce = Periods.InForceOn(_register, new DateOnly(2026, 12, 28));

    [Fact] void should_use_the_more_specific_announcement() =>
        Assert.Equal("Romjul", _inForce!.Name.Value);
}
#endif
