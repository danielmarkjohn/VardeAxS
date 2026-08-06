#if DEBUG
namespace Varde.Progression.for_Levelling.when_showing_progress_through_a_level;

public class and_the_total_is_one_short_of_the_next_level : Specification
{
    double _progress;

    void Because() =>
        _progress = Levelling.ProgressThroughLevel(
            new ExperiencePoints(Levelling.TotalExperienceForLevel(new Level(3)).Value - 1));

    [Fact] void should_show_the_member_all_but_one_point_through_the_level() =>
        Assert.Equal(63d / 64d, _progress, 10);

    [Fact] void should_stop_short_of_a_full_bar() => Assert.True(_progress < 1);
}
#endif
