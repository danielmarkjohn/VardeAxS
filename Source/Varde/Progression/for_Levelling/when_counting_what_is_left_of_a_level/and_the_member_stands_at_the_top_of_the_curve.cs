#if DEBUG
namespace Varde.Progression.for_Levelling.when_counting_what_is_left_of_a_level;

public class and_the_member_stands_at_the_top_of_the_curve : Specification
{
    ExperiencePoints _remaining = null!;

    void Because() =>
        _remaining = Levelling.ExperienceToNextLevel(Levelling.TotalExperienceForLevel(new Level(Levelling.MaxLevel)));

    [Fact] void should_owe_nothing_further() => Assert.Equal(0, _remaining.Value);
}
#endif
