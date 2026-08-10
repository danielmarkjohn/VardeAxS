#if DEBUG
using System.Xml.Linq;

namespace Varde.Resources.for_messageParity.given;

/// <summary>
/// Locates the message corpus — the <c>.resx</c> pairs and the C# that reaches for them — on disk,
/// for the two specs that check the corpus as a whole rather than any one message.
/// </summary>
/// <remarks>
/// Read from disk rather than through the embedded resources or the generated accessors, for the
/// same reason <c>Locales/for_localeKeyParity</c> reads the locale trees from disk: the compiled
/// form only contains what the csproj glob happened to pick up and what somebody remembered to call.
/// A <c>.resx</c> that exists but never got embedded, or a key nothing reads, is invisible from
/// inside the assembly — and those are exactly the states worth failing on.
/// <para>
/// Locating the tree is itself load-bearing. A path that silently resolves to nothing would make
/// both specs pass by finding no violations, which is the false green this whole folder exists to
/// prevent, so <see cref="SourceRoot"/> throws rather than returning an empty result.
/// </para>
/// </remarks>
public static class TheMessageCorpus
{
    /// <summary>
    /// The names of the two things a message may be written as when it is <i>not</i> localized, with
    /// spaces stripped so a reformat cannot slip one past.
    /// </summary>
    /// <remarks>
    /// Matched against the whole call prefix rather than the message text, so an interpolated or
    /// verbatim literal is caught as readily as a plain one. <c>LocalizedMessage.With(...)</c> and a
    /// bare accessor both start with a letter after the arrow and so never match.
    /// </remarks>
    static readonly string[] _hardcodedForms =
    [
        ".WithMessage(\"",
        ".WithMessage($\"",
        ".WithMessage(@\"",
        ".WithMessage(_=>\"",
        ".WithMessage(_=>$\"",
        ".WithMessage(_=>@\"",
        "ValidationResult.Error(\"",
        "ValidationResult.Error($\"",
        "ValidationResult.Error(@\""
    ];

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
    /// Gets the neutral message files, one per module.
    /// </summary>
    /// <returns>Module name mapped to the neutral file's path.</returns>
    public static IReadOnlyDictionary<string, string> NeutralMessageFiles() =>
        Directory.GetFiles(Path.Combine(SourceRoot, "Resources"), "*Messages.resx")
            .Where(path => !Path.GetFileNameWithoutExtension(path).Contains('.', StringComparison.Ordinal))
            .ToDictionary(
                path => Path.GetFileNameWithoutExtension(path).Replace("Messages", string.Empty, StringComparison.Ordinal),
                path => path,
                StringComparer.Ordinal);

    /// <summary>
    /// Reads the key names declared by a <c>.resx</c>.
    /// </summary>
    /// <param name="path">The file to read.</param>
    /// <returns>Every <c>data</c> name in the file.</returns>
    public static IReadOnlySet<string> KeysIn(string path) =>
        XDocument.Load(path)
            .Root!
            .Elements("data")
            .Select(element => element.Attribute("name")!.Value)
            .ToHashSet(StringComparer.Ordinal);

    /// <summary>
    /// Finds every place a person-facing message is written as a literal rather than read from a
    /// <c>.resx</c>, across the code that actually serves requests.
    /// </summary>
    /// <returns>One <c>path:line</c> per offending call site, ready to print.</returns>
    /// <remarks>
    /// Specs, <c>given/</c> contexts, and build output are skipped. A spec asserting the English
    /// wording of a message is doing its job, and that is a different thing from a validator that
    /// can only ever speak English.
    /// </remarks>
    public static IReadOnlyList<string> HardcodedMessageSites()
    {
        var root = SourceRoot;
        var sites = new List<string>();

        foreach (var file in Directory.EnumerateFiles(root, "*.cs", SearchOption.AllDirectories))
        {
            var relative = Path.GetRelativePath(root, file);
            if (IsNotServingCode(relative))
            {
                continue;
            }

            var lines = File.ReadAllLines(file);
            for (var index = 0; index < lines.Length; index++)
            {
                var stripped = lines[index].Replace(" ", string.Empty, StringComparison.Ordinal);
                if (Array.Exists(_hardcodedForms, form => stripped.Contains(form, StringComparison.Ordinal)))
                {
                    sites.Add($"{relative}:{index + 1}");
                }
            }
        }

        return sites;
    }

    static bool IsNotServingCode(string relativePath)
    {
        var segments = relativePath.Split(Path.DirectorySeparatorChar);
        return Array.Exists(
            segments,
            segment =>
                segment.Equals("obj", StringComparison.Ordinal) ||
                segment.Equals("bin", StringComparison.Ordinal) ||
                segment.Equals("given", StringComparison.Ordinal) ||
                segment.StartsWith("when_", StringComparison.Ordinal) ||
                segment.StartsWith("for_", StringComparison.Ordinal));
    }
}
#endif
