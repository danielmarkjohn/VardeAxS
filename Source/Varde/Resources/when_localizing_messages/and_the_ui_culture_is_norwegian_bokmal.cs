#if DEBUG
using System.Globalization;

namespace Varde.Resources.when_localizing_messages;

/// <summary>
/// Guards the whole backend half of localization: that the <c>.nb-NO.resx</c> satellites are
/// actually embedded, that the generated accessors read
/// <see cref="CultureInfo.CurrentUICulture"/> rather than a value captured at type load, and that
/// nothing about the invariant formatting culture prevents a Norwegian message from resolving.
/// </summary>
/// <remarks>
/// Nothing else can see this. The csproj wiring is silent when it is wrong — a satellite that fails
/// to embed does not error, it simply resolves to the neutral English value, and every validator
/// spec still passes because specs assert that a command was rejected rather than what it said.
/// </remarks>
public class and_the_ui_culture_is_norwegian_bokmal : Specification
{
    string _chores = null!;
    string _identity = null!;
    string _planning = null!;
    string _templated = null!;
    CultureInfo _formattingCultureBefore = null!;
    CultureInfo _formattingCultureAfter = null!;

    void Because()
    {
        var previous = CultureInfo.CurrentUICulture;
        try
        {
            _formattingCultureBefore = CultureInfo.CurrentCulture;

            CultureInfo.CurrentUICulture = CultureInfo.GetCultureInfo(
                HomeRequestLocalization.NorwegianBokmalCulture);

            _chores = ChoresMessages.Complete_AlreadyDoneToday;
            _identity = IdentityMessages.SignIn_PinDidNotMatch;
            _planning = PlanningMessages.List_MustNotBeArchived;
            _templated = LocalizedMessage.With(ChoresMessages.Define_RewardTooHigh, 500);
            _formattingCultureAfter = CultureInfo.CurrentCulture;
        }
        finally
        {
            CultureInfo.CurrentUICulture = previous;
        }
    }

    [Fact] void should_resolve_a_chore_message_in_bokmal() =>
        Assert.Equal("Den er allerede gjort i dag", _chores);

    [Fact] void should_resolve_an_identity_message_in_bokmal() =>
        Assert.Equal("Den PIN-koden var feil.", _identity);

    // Planning is the newest satellite and the one a household reaches most often from the tablet.
    // Named here rather than left to the parity spec, which reads the .resx files from disk and so
    // cannot see whether this module's satellite was embedded at all.
    [Fact] void should_resolve_a_planning_message_in_bokmal() =>
        Assert.Equal("Den lista er arkivert", _planning);

    [Fact] void should_fill_a_templated_message_in_bokmal() =>
        Assert.Equal("Én oppgave kan ikke være verdt mer enn 500 kr", _templated);

    // The two cultures are independent, which is the whole point of the design: choosing a message
    // language must not move the decimal separator. Asserted as before-vs-after rather than against
    // InvariantCulture, because the invariant pin is applied by Program.cs and the test host never
    // runs it — pinning the literal value here would assert the host's culture, not the policy.
    [Fact] void should_leave_the_formatting_culture_alone() =>
        Assert.Equal(_formattingCultureBefore, _formattingCultureAfter);
}
#endif
