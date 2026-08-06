#if DEBUG
namespace Varde.Progression.for_Levelling.when_placing_a_total_on_the_curve;

public class and_nothing_has_been_earned : Specification
{
    Level _level = null!;

    void Because() => _level = Levelling.LevelFor(ExperiencePoints.None);

    [Fact] void should_place_the_member_at_the_level_everyone_starts_at() => Assert.Equal(Level.Start, _level);
}
#endif
