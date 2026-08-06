#if DEBUG
namespace Varde.Progression.for_Levelling.when_placing_a_total_on_the_curve;

public class and_the_total_is_one_short_of_a_threshold : Specification
{
    readonly int[] _everyLevelAboveTheFirst = [.. Enumerable.Range(Level.Start.Value + 1, Levelling.MaxLevel - 1)];
    int[] _levelBelowEachOfThem = null!;
    int[] _levelsRead = null!;

    void Because()
    {
        _levelBelowEachOfThem = [.. _everyLevelAboveTheFirst.Select(level => level - 1)];
        _levelsRead =
        [
            .. _everyLevelAboveTheFirst.Select(level =>
                Levelling.LevelFor(new ExperiencePoints(Levelling.TotalExperienceForLevel(new Level(level)).Value - 1)).Value)
        ];
    }

    [Fact] void should_leave_the_member_on_the_level_below() => Assert.Equal(_levelBelowEachOfThem, _levelsRead);
}
#endif
