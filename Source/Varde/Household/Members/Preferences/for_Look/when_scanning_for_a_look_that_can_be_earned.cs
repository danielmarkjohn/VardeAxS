#if DEBUG
namespace Varde.Household.Members.Preferences.for_Look;

/// <summary>
/// No look is ever unlockable, and this is the gate rather than the paragraph asking nicely.
/// </summary>
/// <remarks>
/// <b>Why a gate and not a comment.</b> The mechanism is one small record away from existing —
/// <c>UnlockLadder.IsUnlocked(level, unlocksAt, levelsInPlay)</c> is right there, <c>D1</c>'s ladder
/// already gates chores and rewards, and "unlock a new colour at level 5" is the single most natural
/// feature request anyone will ever make of this enum. It will be proposed in good faith, it will
/// look like an extension of a decision that already exists, and it is not one: the ladder gates
/// <i>work</i>, and a look is not work.
/// <para>
/// <b>What it would cost.</b> A locked look a child can see and cannot have is a visible ranking,
/// which <c>DECIDED-D3</c> refuses outright. And <c>NEURODIVERGENCE.md</c> §3.10 names the harm more
/// precisely than a rule can: the interest as <b>lever</b> rather than <b>medium</b>, where <i>"on
/// the day you are least able to perform, the thing that would have helped you is withdrawn."</i> A
/// member's colours are a regulation resource on a bad day. They must not be contingent on a good
/// one.
/// </para>
/// <para>
/// So: no look you earn, no look that expires, no look tied to a streak, no seasonal look that
/// arrives and leaves, and no look another member can see you do not have. If this spec goes red,
/// the change under it is a product decision for the owner and not a feature.
/// </para>
/// <para>
/// ⚠️ <b>Serving code only — spec folders are excluded deliberately.</b> <c>Rewards/Claim</c>'s specs
/// legitimately name <see cref="Look"/> because they seed a whole <c>MemberPresentationSet</c>, and a
/// scan that counted those would be red on arrival and switched off within the day. The shape being
/// forbidden is a look reaching the <i>progression or rewards machinery</i>, which lives outside
/// <c>when_*</c>, <c>for_*</c> and <c>given/</c>.
/// </para>
/// </remarks>
public class when_scanning_for_a_look_that_can_be_earned : Specification
{
    /// <summary>The two module trees a look must never reach.</summary>
    /// <remarks>
    /// <c>Progression</c> owns levelling and the unlock ladder; <c>Rewards</c> owns the catalogue and
    /// what a member spends on it. Between them they are every mechanism in the app that could make
    /// something contingent on having done enough.
    /// </remarks>
    static readonly string[] _mustNotKnowAboutLooks = ["Progression", "Rewards"];

    IReadOnlyList<string> _sites = null!;

    void Because() => _sites = Sites();

    [Fact] void should_find_no_way_to_earn_a_look()
    {
        var report = string.Join(
            Environment.NewLine,
            [
                $"{_sites.Count} reference(s) to Look in the progression or rewards machinery.",
                "A look is taste, not work. It is free, for everyone, from day one, forever —",
                "see the remarks on this spec and on the Look enum before changing either.",
                string.Empty,
                .. _sites
            ]);

        Assert.True(_sites.Count == 0, report);
    }

    static IReadOnlyList<string> Sites()
    {
        var root = for_specDiscipline.given.TheSpecCorpus.SourceRoot;
        var sites = new List<string>();

        foreach (var module in _mustNotKnowAboutLooks)
        {
            var tree = Path.Combine(root, module);
            if (!Directory.Exists(tree))
            {
                throw new InvalidOperationException(
                    $"'{tree}' does not exist, so this scan would pass by finding nothing. " +
                    "Fix the path rather than the assertion.");
            }

            foreach (var file in Directory.EnumerateFiles(tree, "*.cs", SearchOption.AllDirectories))
            {
                var relative = Path.GetRelativePath(root, file);
                if (IsSpecCode(relative) || IsBuildOutput(relative)) continue;

                var lines = File.ReadAllLines(file);
                for (var index = 0; index < lines.Length; index++)
                {
                    var line = lines[index];
                    var stripped = line.TrimStart();
                    if (stripped.StartsWith("//", StringComparison.Ordinal) ||
                        stripped.StartsWith("///", StringComparison.Ordinal))
                    {
                        continue;
                    }

                    if (NamesTheEnum(line)) sites.Add($"{relative}:{index + 1}");
                }
            }
        }

        return sites;
    }

    // Word-boundary-ish matching, so `Looking`, `Lookup` and `OutLook` do not count. The enum is
    // always reached as `Look.` or declared as a type followed by a name.
    static bool NamesTheEnum(string line) =>
        line.Contains("Look.", StringComparison.Ordinal) ||
        line.Contains("Look ", StringComparison.Ordinal) ||
        line.Contains("Look?", StringComparison.Ordinal) ||
        line.Contains("<Look>", StringComparison.Ordinal);

    static bool IsSpecCode(string relativePath) =>
        Array.Exists(
            relativePath.Split(Path.DirectorySeparatorChar),
            segment =>
                segment.Equals("given", StringComparison.Ordinal) ||
                segment.StartsWith("when_", StringComparison.Ordinal) ||
                segment.StartsWith("for_", StringComparison.Ordinal));

    static bool IsBuildOutput(string relativePath) =>
        Array.Exists(
            relativePath.Split(Path.DirectorySeparatorChar),
            segment =>
                segment.Equals("obj", StringComparison.Ordinal) ||
                segment.Equals("bin", StringComparison.Ordinal));
}
#endif
