#if DEBUG
namespace Varde.Progression.for_Levelling.when_counting_what_is_left_of_a_level;

public class and_the_total_sits_exactly_on_a_threshold : Specification
{
    ExperiencePoints _fromTheStart = null!;
    ExperiencePoints _fromTheSecondLevel = null!;

    void Because()
    {
        _fromTheStart = Levelling.ExperienceToNextLevel(ExperiencePoints.None);
        _fromTheSecondLevel = Levelling.ExperienceToNextLevel(Levelling.TotalExperienceForLevel(new Level(2)));
    }

    [Fact] void should_owe_the_whole_of_the_first_level() => Assert.Equal(48, _fromTheStart.Value);

    [Fact] void should_owe_the_whole_of_the_second_level() => Assert.Equal(64, _fromTheSecondLevel.Value);
}
#endif
