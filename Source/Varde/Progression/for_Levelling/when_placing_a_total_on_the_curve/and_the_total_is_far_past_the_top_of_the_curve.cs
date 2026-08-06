#if DEBUG
namespace Varde.Progression.for_Levelling.when_placing_a_total_on_the_curve;

public class and_the_total_is_far_past_the_top_of_the_curve : Specification
{
    Level _level = null!;

    void Because() => _level = Levelling.LevelFor(new ExperiencePoints(1_000_000));

    [Fact] void should_hold_the_member_at_the_highest_level() => Assert.Equal(Levelling.MaxLevel, _level.Value);
}
#endif
