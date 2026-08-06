#if DEBUG
namespace Varde.Progression.for_Levelling.when_showing_progress_through_a_level;

public class and_the_total_sits_exactly_on_a_threshold : Specification
{
    readonly int[] _everyLevelBelowTheTop = [.. Enumerable.Range(Level.Start.Value, Levelling.MaxLevel - 1)];
    double[] _noProgressAtAll = null!;
    double[] _progress = null!;

    void Because()
    {
        _noProgressAtAll = [.. _everyLevelBelowTheTop.Select(_ => 0d)];
        _progress =
        [
            .. _everyLevelBelowTheTop.Select(level =>
                Levelling.ProgressThroughLevel(Levelling.TotalExperienceForLevel(new Level(level))))
        ];
    }

    [Fact] void should_show_the_member_at_the_very_start_of_the_level() => Assert.Equal(_noProgressAtAll, _progress);
}
#endif
