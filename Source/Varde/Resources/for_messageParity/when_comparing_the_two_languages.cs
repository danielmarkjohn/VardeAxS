#if DEBUG
using Varde.Resources.for_messageParity.given;

namespace Varde.Resources.for_messageParity;

/// <summary>
/// Every module has both message files, and the two carry exactly the same keys.
/// </summary>
/// <remarks>
/// A key present in the neutral file and missing from <c>nb-NO</c> falls back to English rather than
/// throwing, which is deliberate — a half-translated build degrades to a readable sentence instead of
/// an exception in front of a child. That safety net is also what makes an untranslated key
/// impossible to notice, so it is checked here rather than left to be discovered on the tablet.
/// <para>
/// The reverse direction — a key left behind in <c>nb-NO</c> after the neutral file dropped it — is
/// invisible to the compiler too, and is dead weight that reads as a translation somebody can rely
/// on. Both directions are asserted for the same reason
/// <c>Locales/for_localeKeyParity</c> asserts both on the frontend.
/// </para>
/// </remarks>
public class when_comparing_the_two_languages : Specification
{
    readonly List<string> _missingTranslations = [];
    readonly List<string> _orphanTranslations = [];
    readonly List<string> _modulesWithoutNorwegian = [];

    void Because()
    {
        foreach (var (module, neutralPath) in TheMessageCorpus.NeutralMessageFiles())
        {
            var norwegianPath = neutralPath.Replace("Messages.resx", "Messages.nb-NO.resx", StringComparison.Ordinal);
            if (!File.Exists(norwegianPath))
            {
                _modulesWithoutNorwegian.Add(module);
                continue;
            }

            var neutral = TheMessageCorpus.KeysIn(neutralPath);
            var norwegian = TheMessageCorpus.KeysIn(norwegianPath);

            _missingTranslations.AddRange(neutral.Except(norwegian, StringComparer.Ordinal).Select(key => $"{module}: {key}"));
            _orphanTranslations.AddRange(norwegian.Except(neutral, StringComparer.Ordinal).Select(key => $"{module}: {key}"));
        }
    }

    [Fact] void should_find_a_norwegian_file_for_every_module()
    {
        var report = $"No .nb-NO.resx for: {string.Join(", ", _modulesWithoutNorwegian)}";
        Assert.True(_modulesWithoutNorwegian.Count == 0, report);
    }

    [Fact] void should_find_every_english_message_translated()
    {
        var report = Report("have no Norwegian translation and fall back to English", _missingTranslations);
        Assert.True(_missingTranslations.Count == 0, report);
    }

    [Fact] void should_find_no_translation_left_behind_by_a_dropped_english_message()
    {
        var report = Report("have no English original left and are never read", _orphanTranslations);
        Assert.True(_orphanTranslations.Count == 0, report);
    }

    static string Report(string whatIsWrong, List<string> keys) =>
        string.Join(Environment.NewLine, [$"{keys.Count} message(s) {whatIsWrong}:", string.Empty, .. keys]);
}
#endif
