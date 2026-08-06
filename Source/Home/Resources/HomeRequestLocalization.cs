using System.Globalization;
using Microsoft.AspNetCore.Localization;

namespace Home.Resources;

/// <summary>
/// The request-localization policy: which language the backend answers a request in, and which
/// culture it computes in.
/// </summary>
/// <remarks>
/// <para>
/// Two cultures, deliberately different, because they answer two different questions.
/// </para>
/// <para>
/// <b>The formatting culture</b> (<see cref="CultureInfo.CurrentCulture"/>) decides how numbers and
/// dates are parsed and rendered. It stays <see cref="CultureInfo.InvariantCulture"/> on every
/// request, always. HomeApp speaks invariant end to end — <c>Program.cs</c> pins it at startup —
/// because a decimal separator that follows the caller's browser is how <c>12.50</c> becomes
/// <c>1250</c> on a Norwegian phone and nobody notices until pocket money is wrong. Formatting is
/// wire behaviour, not a preference.
/// </para>
/// <para>
/// <b>The UI culture</b> (<see cref="CultureInfo.CurrentUICulture"/>) decides which
/// <c>.resx</c> a message is read from, and that <i>is</i> a preference: it follows the request's
/// <c>Accept-Language</c> header, which the frontend sends on every call from the locale the user
/// picked. That is the whole reason validator messages use the lazy
/// <c>.WithMessage(_ =&gt; &lt;Module&gt;Messages.&lt;Key&gt;)</c> form — the generated accessor
/// reads <see cref="CultureInfo.CurrentUICulture"/> at the moment it is touched, so a validator
/// instance constructed once and reused still answers each request in that request's language.
/// </para>
/// <para>
/// The default UI culture is Norwegian Bokmål rather than the neutral English. The household this
/// app is for is Norwegian and the primary user is seven; a request that arrives without a
/// recognizable <c>Accept-Language</c> (a stripped proxy header, a bookmarked call, a probe) should
/// fail into the language she reads, not into the one the developer writes in. English is never
/// guessed at — it is chosen, by a header the frontend always sends.
/// </para>
/// </remarks>
public static class HomeRequestLocalization
{
    /// <summary>The BCP-47 culture code for English — the neutral, untranslated resources.</summary>
    public const string EnglishCulture = "en";

    /// <summary>The BCP-47 culture code for Norwegian Bokmål.</summary>
    /// <remarks>
    /// <c>nb-NO</c>, not the deprecated <c>no</c> macrolanguage: <c>no</c> resolves to a neutral
    /// culture that .NET will not match a <c>nb-NO</c> satellite against.
    /// </remarks>
    public const string NorwegianBokmalCulture = "nb-NO";

    /// <summary>
    /// Gets the UI cultures HomeApp localizes messages into.
    /// </summary>
    /// <remarks>
    /// Kept in step with the frontend's locale folders by hand — <c>Locales/en/</c> maps to
    /// <see cref="EnglishCulture"/> and <c>Locales/no/</c> to <see cref="NorwegianBokmalCulture"/>,
    /// through <c>getAcceptLanguage()</c> in <c>Locales/Strings.ts</c>.
    /// </remarks>
    public static IReadOnlyList<string> SupportedUiCultures { get; } = [EnglishCulture, NorwegianBokmalCulture];

    /// <summary>
    /// Builds the request-localization options.
    /// </summary>
    /// <returns>Options that vary the UI culture per request and pin the formatting culture.</returns>
    public static RequestLocalizationOptions Create() =>
        new()
        {
            // Formatting: invariant, and only invariant. SupportedCultures holding exactly one entry
            // is what makes that structural — there is no second value the negotiation could land on.
            SupportedCultures = [CultureInfo.InvariantCulture],
            SupportedUICultures = [.. SupportedUiCultures.Select(CultureInfo.GetCultureInfo)],
            ApplyCurrentCultureToResponseHeaders = true,

            // Invariant formatting, Bokmål messages, for a request that selects no language.
            DefaultRequestCulture = new RequestCulture(
                CultureInfo.InvariantCulture,
                CultureInfo.GetCultureInfo(NorwegianBokmalCulture)),

            // Accept-Language is the only language selector. The query-string and cookie providers
            // ASP.NET registers by default are dropped: a stale culture cookie on the kitchen tablet,
            // or a ?culture= someone pasted, must not be able to override what the app is showing.
            RequestCultureProviders = [new AcceptLanguageHeaderRequestCultureProvider()],
        };
}
