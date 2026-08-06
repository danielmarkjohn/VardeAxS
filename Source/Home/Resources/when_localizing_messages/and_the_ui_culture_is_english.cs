#if DEBUG
using System.Globalization;

namespace Home.Resources.when_localizing_messages;

/// <summary>
/// The English half of the same guard: the neutral <c>.resx</c> resolves under <c>en</c>, and the
/// two languages genuinely differ.
/// </summary>
/// <remarks>
/// Asserting that they differ is the point. A satellite that silently failed to embed would make
/// every Norwegian lookup fall back to the neutral English value — and the Bokmål spec beside this
/// one would then be the only thing that noticed.
/// </remarks>
public class and_the_ui_culture_is_english : Specification
{
    string _chores = null!;
    string _identity = null!;

    void Because()
    {
        var previous = CultureInfo.CurrentUICulture;
        try
        {
            CultureInfo.CurrentUICulture = CultureInfo.GetCultureInfo(
                HomeRequestLocalization.EnglishCulture);

            _chores = ChoresMessages.Complete_AlreadyDoneToday;
            _identity = IdentityMessages.SignIn_PinDidNotMatch;
        }
        finally
        {
            CultureInfo.CurrentUICulture = previous;
        }
    }

    [Fact] void should_resolve_a_chore_message_in_english() =>
        Assert.Equal("That one is already done today", _chores);

    [Fact] void should_resolve_an_identity_message_in_english() =>
        Assert.Equal("That PIN did not match.", _identity);
}
#endif
