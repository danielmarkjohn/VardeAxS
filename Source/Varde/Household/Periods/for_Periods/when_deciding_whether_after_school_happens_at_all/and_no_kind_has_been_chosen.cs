#if DEBUG
namespace Varde.Household.Periods.for_Periods.when_deciding_whether_after_school_happens_at_all;

// The unset sentinel suppresses nothing, for the same reason it empties nothing: a routine step
// must not disappear on account of a value nobody chose.
public class and_no_kind_has_been_chosen : Specification
{
    bool _suppressed;

    void Because() => _suppressed = Periods.SuppressesAfterSchool(PeriodKind.None);

    [Fact] void should_leave_the_day_alone() => Assert.False(_suppressed);
}
#endif
