#if DEBUG
using System.Runtime.CompilerServices;

namespace Varde.for_specDiscipline.given;

/// <summary>
/// Locates the spec corpus on disk and scans it for assertion shapes that cannot fail for the reason
/// their spec claims to be about.
/// </summary>
/// <remarks>
/// Read from disk rather than through reflection over the loaded assembly, for the same reason
/// <c>Resources/for_messageParity</c> reads the <c>.resx</c> tree from disk: an assertion is a
/// syntactic shape, and the compiled form has already thrown away the distinction between a call and
/// the comment beside it.
/// <para>
/// Locating the tree is itself load-bearing. A path that silently resolved to nothing would make the
/// spec pass by finding no violations, which is the exact false green this folder exists to prevent,
/// so <see cref="SourceRoot"/> throws rather than returning an empty result.
/// </para>
/// </remarks>
public static class TheSpecCorpus
{
    /// <summary>
    /// The assertion that says a command was rejected without saying which rule rejected it.
    /// </summary>
    /// <remarks>
    /// Spaces are stripped from each line before matching, so a reformat or a line break cannot slip
    /// one past. The trailing <c>()</c> is what keeps <c>ShouldHaveValidationErrorFor</c> and
    /// <c>ShouldHaveValidationErrorBecauseOf</c> — the two correct forms, used about 124 times
    /// between them — from matching.
    /// <para>
    /// ⚠️ <b>Writing the needle here makes this file a violation of the rule it encodes</b> — the scan
    /// covers every <c>given/</c> folder and this file sits in one, which is how the gate failed on
    /// its own first clean run. <see cref="ScannerPath"/> is the answer; splitting the literal in two
    /// was the first attempt and it does not survive the zero-warning gate, because <c>RCS1190</c>
    /// asks for the halves to be joined and joining them restores the self-match.
    /// </para>
    /// </remarks>
    const string BlanketAssertion = ".ShouldHaveValidationErrors()";

    /// <summary>
    /// Gets this file's own path, baked in at compile time, so the scan can skip the one file that
    /// has to name the shape it is looking for.
    /// </summary>
    /// <param name="path">Supplied by the compiler; never passed by a caller.</param>
    /// <returns>The absolute path of this source file as it was compiled.</returns>
    /// <remarks>
    /// Preferred to matching on the file name because it survives a rename and a move without anyone
    /// remembering this exists — the value is recomputed by the compile that would have broken it.
    /// The cost is that a genuine blanket assertion written <i>in this file</i> would be skipped, and
    /// that is a knowingly accepted hole in the one file whose reader is least likely to add one.
    /// </remarks>
    static string ScannerPath([CallerFilePath] string path = "") => path;

    /// <summary>
    /// Gets <c>Source/Varde</c>, found by walking up from the test assembly until the csproj appears.
    /// </summary>
    /// <exception cref="InvalidOperationException">Thrown when the tree cannot be found, so a broken
    /// lookup fails loudly instead of reporting a clean scan of nothing.</exception>
    public static string SourceRoot
    {
        get
        {
            var directory = new DirectoryInfo(AppContext.BaseDirectory);
            while (directory is not null)
            {
                if (File.Exists(Path.Combine(directory.FullName, "Varde.csproj")))
                {
                    return directory.FullName;
                }

                directory = directory.Parent;
            }

            throw new InvalidOperationException(
                $"Could not find Varde.csproj above '{AppContext.BaseDirectory}'. The corpus specs cannot run.");
        }
    }

    /// <summary>
    /// Finds every place a rejection is asserted without naming the rule that caused it.
    /// </summary>
    /// <returns>One <c>path:line</c> per offending assertion, ready to print.</returns>
    /// <remarks>
    /// Only spec folders are scanned — <c>when_*/</c>, <c>for_*/</c> and <c>given/</c> — because that
    /// is the only place the shape can occur.
    /// <para>
    /// ⚠️ <b>Comment lines are skipped deliberately, and that is not a loophole being left open.</b>
    /// <c>Chores/Complete/when_completing_a_chore/and_a_sibling_already_did_this_shared_chore_today.cs</c>
    /// names the blanket form twice in its own comments, to record how the already-done-by-another
    /// rule shipped green while the validator underneath it was throwing. That account is the most
    /// valuable text about this defect in the tree, and a gate that forbade writing it down would
    /// delete the reason the gate exists.
    /// </para>
    /// <para>
    /// The cost is a trailing comment on a line of code: <c>Foo(); // ShouldHaveValidationErrors()</c>
    /// is skipped along with the statement beside it. That shape does not occur here, and the
    /// alternative — parsing C# to be sure — buys precision this gate does not need.
    /// </para>
    /// </remarks>
    public static IReadOnlyList<string> BlanketRejectionAssertions()
    {
        var root = SourceRoot;
        var scanner = Path.GetFullPath(ScannerPath());
        var sites = new List<string>();

        foreach (var file in Directory.EnumerateFiles(root, "*.cs", SearchOption.AllDirectories))
        {
            var relative = Path.GetRelativePath(root, file);
            if (!IsSpecCode(relative) ||
                Path.GetFullPath(file).Equals(scanner, StringComparison.Ordinal))
            {
                continue;
            }

            var lines = File.ReadAllLines(file);
            for (var index = 0; index < lines.Length; index++)
            {
                var stripped = lines[index].Replace(" ", string.Empty, StringComparison.Ordinal);
                if (stripped.StartsWith("//", StringComparison.Ordinal))
                {
                    continue;
                }

                if (stripped.Contains(BlanketAssertion, StringComparison.Ordinal))
                {
                    sites.Add($"{relative}:{index + 1}");
                }
            }
        }

        return sites;
    }

    static bool IsSpecCode(string relativePath)
    {
        var segments = relativePath.Split(Path.DirectorySeparatorChar);
        if (Array.Exists(
            segments,
            segment =>
                segment.Equals("obj", StringComparison.Ordinal) ||
                segment.Equals("bin", StringComparison.Ordinal)))
        {
            return false;
        }

        return Array.Exists(
            segments,
            segment =>
                segment.Equals("given", StringComparison.Ordinal) ||
                segment.StartsWith("when_", StringComparison.Ordinal) ||
                segment.StartsWith("for_", StringComparison.Ordinal));
    }
}
#endif
