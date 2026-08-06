#if DEBUG
namespace Varde.Progression.for_Levelling.when_showing_progress_through_a_level;

public class and_the_member_stands_at_the_top_of_the_curve : Specification
{
    double _progress;

    void Because() =>
        _progress = Levelling.ProgressThroughLevel(Levelling.TotalExperienceForLevel(new Level(Levelling.MaxLevel)));

    [Fact] void should_show_a_full_bar() => Assert.Equal(1d, _progress, 10);
}
#endif
