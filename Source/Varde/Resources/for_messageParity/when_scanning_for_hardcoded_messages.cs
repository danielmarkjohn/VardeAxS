#if DEBUG
using Varde.Resources.for_messageParity.given;

namespace Varde.Resources.for_messageParity;

/// <summary>
/// Every person-facing validation message is read from a <c>.resx</c>, never written as a literal.
/// </summary>
/// <remarks>
/// The rule is stated in <c>slice.md</c> invariant 16 and had nothing enforcing it, which is exactly
/// how the whole <c>Planning</c> module came to answer a Norwegian household in English and how ten
/// <c>Rewards</c> rules came to sit next to translations that were already written and shipping. A
/// literal compiles, passes every validator spec — those assert that a command was rejected, not
/// what it said — and is only ever noticed by the person it fails in front of.
/// <para>
/// This is the backend twin of <c>Locales/for_localeKeyParity</c>, and it exists for the same reason:
/// the failure is silent, cheap to introduce, and invisible to the compiler.
/// </para>
/// </remarks>
public class when_scanning_for_hardcoded_messages : Specification
{
    IReadOnlyList<string> _sites = null!;

    void Because() => _sites = TheMessageCorpus.HardcodedMessageSites();

    [Fact] void should_find_no_message_written_as_a_literal()
    {
        var report = string.Join(
            Environment.NewLine,
            [
                $"{_sites.Count} person-facing message(s) are hardcoded rather than read from a .resx.",
                "Move each to Resources/<Module>Messages.resx and its .nb-NO.resx, then reference it as",
                ".WithMessage(_ => <Module>Messages.<Key>) — the lazy accessor, never a captured string.",
                string.Empty,
                .. _sites
            ]);

        Assert.True(_sites.Count == 0, report);
    }
}
#endif
