#if DEBUG
namespace Varde.Progression.for_Levelling.when_placing_a_total_on_the_curve;

// pi-lens-ignore: lsp:CS0246
public class and_twelve_weeks_hold_different_daily_paces : Specification
{
    const int Days = 12 * 7;
    const int ExperiencePerChore = 20;
    readonly int[] _dailyChores = [2, 3, 4];
    readonly int[] _expectedLevels = [19, 23, 27];
    int[] _levels = null!;

    void Because() =>
        _levels =
        [
            .. _dailyChores.Select(chores =>
                Levelling.LevelFor(new ExperiencePoints(chores * ExperiencePerChore * Days)).Value),
        ];

    // pi-lens-ignore: lsp:CS0103, lsp:CS0246
    [Fact] void should_keep_the_three_paces_distinct() => Assert.Equal(_expectedLevels, _levels);
}
#endif
