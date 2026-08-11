#if DEBUG
namespace Varde.Household.Periods.for_Periods.when_deciding_whether_after_school_happens_at_all;

// This is the whole of what Ferie does, and it is why PeriodKind is behaviour rather than a label.
// A step anchored EtterSkolen has no cue to fire on in a week with no school day in it; the other
// six anchors are untouched, because a holiday morning still has a «når jeg våkner».
public class and_it_is_a_holiday_at_home : Specification
{
    bool _suppressed;

    void Because() => _suppressed = Periods.SuppressesAfterSchool(PeriodKind.Ferie);

    [Fact] void should_stop_after_school_from_happening() => Assert.True(_suppressed);
}
#endif
