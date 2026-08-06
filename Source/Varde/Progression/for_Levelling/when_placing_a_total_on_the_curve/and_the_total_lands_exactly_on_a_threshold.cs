#if DEBUG
namespace Varde.Progression.for_Levelling.when_placing_a_total_on_the_curve;

public class and_the_total_lands_exactly_on_a_threshold : Specification
{
    readonly int[] _everyLevel = [.. Enumerable.Range(Level.Start.Value, Levelling.MaxLevel)];
    int[] _levelsRead = null!;

    void Because() =>
        _levelsRead =
        [
            .. _everyLevel.Select(level =>
                Levelling.LevelFor(Levelling.TotalExperienceForLevel(new Level(level))).Value)
        ];

    [Fact] void should_read_back_the_level_it_priced() => Assert.Equal(_everyLevel, _levelsRead);
}
#endif
