#if DEBUG
using Varde.for_specDiscipline.given;

namespace Varde.for_specDiscipline;

/// <summary>
/// Every rejection spec names the rule that rejected the command, rather than only that one did.
/// </summary>
/// <remarks>
/// The rule is stated in <c>specs.md</c> and had nothing enforcing it, which is the whole reason this
/// file exists. <c>ShouldHaveValidationErrors()</c> asserts that a command was refused without
/// asserting <i>why</i>, so it passes when a different rule fires, and it passes when the validator
/// <b>throws</b> — Arc catches a throwing validator and refuses the command with a generic message,
/// so the spec is green against a rule that never ran.
/// <para>
/// <b>The history is the argument for a gate rather than another paragraph of prose.</b> A session
/// swept 60 blanket assertions to 0 and left the corpus saying to write them, so <c>specs.md</c> and
/// the <c>add-slice</c>, <c>write-specs</c> and <c>review-code</c> instructions went on generating
/// them; seven came back, and because the <i>reviewer's</i> checklist prescribed the same form,
/// review could not catch it. The generator and the filter had the same defect. Correcting the corpus
/// fixes the generator, and this spec is the filter that does not read the corpus.
/// </para>
/// <para>
/// This is the spec-discipline twin of <c>Resources/for_messageParity</c>, and it exists for the same
/// reason: the failure is silent, cheap to introduce, and invisible to the compiler.
/// </para>
/// </remarks>
public class when_scanning_for_blanket_rejection_assertions : Specification
{
    IReadOnlyList<string> _sites = null!;

    void Because() => _sites = TheSpecCorpus.BlanketRejectionAssertions();

    [Fact] void should_find_no_rejection_asserted_without_its_rule()
    {
        var report = string.Join(
            Environment.NewLine,
            [
                $"{_sites.Count} rejection assertion(s) say a command was refused without saying which rule refused it.",
                "Assert the message the rule actually raises instead:",
                "    _result.ShouldHaveValidationErrorFor(<Module>Messages.<Key>)",
                "and for a message carrying a value, format it the way the validator does:",
                "    _result.ShouldHaveValidationErrorFor(LocalizedMessage.With(<Module>Messages.<Key>, <value>))",
                string.Empty,
                .. _sites
            ]);

        Assert.True(_sites.Count == 0, report);
    }
}
#endif
