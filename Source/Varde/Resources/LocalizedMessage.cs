using System.Globalization;

namespace Varde.Resources;

/// <summary>
/// Fills the placeholders in a localized message.
/// </summary>
/// <remarks>
/// <para>
/// The one supported way to build a message that carries a value. Two things have to be true at
/// once and they pull in opposite directions:
/// </para>
/// <list type="bullet">
/// <item>
/// The <i>sentence</i> must be resolved late, under the request's UI culture, so it comes out in the
/// language the caller asked for. That is why the format string arrives as an argument rather than
/// being captured anywhere — the caller passes
/// <c>&lt;Module&gt;Messages.&lt;Key&gt;</c>, which is read at the moment of the call.
/// </item>
/// <item>
/// The <i>values</i> substituted into it are formatted <see cref="CultureInfo.InvariantCulture"/>,
/// like everything else the backend computes. A count of minutes or a limit in kroner is data, not
/// prose, and it must not acquire a Norwegian decimal comma on its way through a translated string.
/// </item>
/// </list>
/// <para>
/// This is also why a cached <c>CompositeFormat</c> (which CA1863 would otherwise suggest) is wrong
/// here rather than merely unnecessary: a <c>CompositeFormat</c> is built from one specific string,
/// so caching one would freeze the message in whichever language happened to be current when the
/// cache was filled — the exact defect the lazy accessors exist to prevent.
/// </para>
/// </remarks>
public static class LocalizedMessage
{
    /// <summary>
    /// Formats a localized message, substituting its arguments invariantly.
    /// </summary>
    /// <param name="message">
    /// The message, read from a generated <c>&lt;Module&gt;Messages</c> accessor at the call site so
    /// it resolves under the current request's UI culture.
    /// </param>
    /// <param name="arguments">The values to substitute for <c>{0}</c>, <c>{1}</c>, and so on.</param>
    /// <returns>The message with its placeholders filled.</returns>
    public static string With(string message, params object?[] arguments) =>
        string.Format(CultureInfo.InvariantCulture, message, arguments);
}
