using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Varde.Serialization;

/// <summary>
/// Reads and writes a <see cref="FlagsAttribute"/> enum as the number it is, without asking whether
/// somebody happened to give that particular combination a name.
/// </summary>
/// <typeparam name="T">The flags enum being converted.</typeparam>
/// <remarks>
/// <b>This exists because <c>Cratis.Json.EnumConverter&lt;T&gt;</c> tests every incoming value with
/// <see cref="Enum.IsDefined(Type, object)"/>, and that is the wrong question to ask about a flags
/// enum.</b> A flags enum's whole point is that combinations are composed at runtime; only the few
/// that were common enough to deserve a name — <see cref="Chores.Weekdays.SchoolDays"/>,
/// <see cref="Kitchen.MainIngredient.Meat"/> — are declared members. Every other combination is
/// equally valid and equally meant.
/// <para>
/// The failure it caused is the worst shape a defect comes in: the value <i>writes</i> without
/// complaint, because <c>Write</c> just emits a number, and then throws on the way back out —
/// <c>Unable to convert "5" to Enum "Varde.Chores.Weekdays". Value is not defined.</c> — taking the
/// projection down with it. Nothing is wrong at the moment the mistake is made; the event is in the
/// log, permanently, and the read model that needs it can never be built again. "Ta ut søpla på
/// mandager og onsdager" is <c>Monday | Wednesday</c>, which is <c>5</c>, which is not a declared
/// member, and it was unreadable. So was <c>Beef | Shellfish</c> (<c>20</c>) and
/// <c>Everyday | Weekend</c> (<c>3</c>).
/// </para>
/// <para>
/// Only <see cref="FlagsAttribute"/> enums are taken over — see <see cref="FlagsEnumConverters"/>
/// for why the plain ones are deliberately left with Cratis' behaviour.
/// </para>
/// </remarks>
public class FlagsEnumConverter<T> : JsonConverter<T>
    where T : struct, Enum
{
    /// <summary>
    /// Reads a flags enum from JSON.
    /// </summary>
    /// <param name="reader">The reader to read from.</param>
    /// <param name="typeToConvert">The type being converted.</param>
    /// <param name="options">The serializer options in play.</param>
    /// <returns>The value, whether or not the combination has a name.</returns>
    /// <exception cref="JsonException">The token was neither a number nor a parseable name.</exception>
    /// <remarks>
    /// Strings are still accepted, and <see cref="Enum.TryParse{T}(string, bool, out T)"/> handles
    /// both a single name and the comma-separated list .NET writes for a composite — so a hand-edited
    /// document or a client that sends <c>"Monday, Wednesday"</c> keeps working. It is never what
    /// this app writes; <see cref="Write"/> emits a number, as Cratis does.
    /// </remarks>
    public override T Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        switch (reader.TokenType)
        {
            case JsonTokenType.Number:
                // No IsDefined test, and that omission is the entire fix. Enum.ToObject on an
                // undefined combination is exactly right for a flags enum: the bits are the value.
                return (T)Enum.ToObject(typeof(T), reader.GetInt32());

            case JsonTokenType.String:
                var name = reader.GetString();
                if (Enum.TryParse<T>(name, true, out var parsed))
                {
                    return parsed;
                }

                throw new JsonException($"Unable to convert \"{name}\" to the flags enum \"{typeof(T).FullName}\".");

            default:
                throw new JsonException(
                    $"Unexpected token {reader.TokenType} when reading the flags enum \"{typeof(T).FullName}\".");
        }
    }

    /// <summary>
    /// Writes a flags enum to JSON.
    /// </summary>
    /// <param name="writer">The writer to write to.</param>
    /// <param name="value">The value to write.</param>
    /// <param name="options">The serializer options in play.</param>
    /// <remarks>
    /// Byte-for-byte what <c>Cratis.Json.EnumConverter&lt;T&gt;</c> writes, on purpose. The write
    /// side was never broken, and every value already in the event log — and every TypeScript proxy
    /// that treats these as <c>number</c> — depends on the wire format staying a plain number.
    /// </remarks>
    public override void Write(Utf8JsonWriter writer, T value, JsonSerializerOptions options) =>
        writer.WriteNumberValue(Convert.ToInt32(value, CultureInfo.InvariantCulture));
}

/// <summary>
/// Supplies a <see cref="FlagsEnumConverter{T}"/> for every <see cref="FlagsAttribute"/> enum.
/// </summary>
/// <remarks>
/// Deliberately claims <i>only</i> flags enums. A plain enum has no combinations, so every value it
/// can legitimately hold is a declared member, and there Cratis' <c>Enum.IsDefined</c> check is a
/// genuine guard worth keeping: it catches a document carrying a number that no longer maps to
/// anything after a member was removed. Taking over all enums would throw that away to fix a problem
/// plain enums do not have.
/// </remarks>
public class FlagsEnumConverters : JsonConverterFactory
{
    /// <summary>
    /// Whether a type is a flags enum, and so belongs to this converter.
    /// </summary>
    /// <param name="typeToConvert">The type being considered.</param>
    /// <returns>True for an enum carrying <see cref="FlagsAttribute"/>.</returns>
    public override bool CanConvert(Type typeToConvert) =>
        typeToConvert.IsEnum && typeToConvert.IsDefined(typeof(FlagsAttribute), false);

    /// <summary>
    /// Builds the converter for one flags enum.
    /// </summary>
    /// <param name="typeToConvert">The flags enum to build a converter for.</param>
    /// <param name="options">The serializer options in play.</param>
    /// <returns>A <see cref="FlagsEnumConverter{T}"/> closed over the enum.</returns>
    public override JsonConverter CreateConverter(Type typeToConvert, JsonSerializerOptions options) =>
        (JsonConverter)Activator.CreateInstance(typeof(FlagsEnumConverter<>).MakeGenericType(typeToConvert))!;
}

/// <summary>
/// The JSON serialization policy Varde adds on top of the Cratis defaults.
/// </summary>
/// <remarks>
/// One thing, applied in the two places <c>Program.cs</c> can reach, because Cratis keeps a separate
/// <see cref="JsonSerializerOptions"/> for each half of itself and neither inherits from the other:
/// <list type="bullet">
/// <item>
/// <c>ArcOptions.JsonSerializerOptions</c> — command bodies and query results. This is the one a
/// parent hits first: a command carrying an undeclared flag combination fails to deserialize before
/// any validator sees it, so "hver mandag og onsdag" is a 500 rather than a chore.
/// </item>
/// <item>
/// <c>ChronicleOptions.JsonSerializerOptions</c> — event payloads on the way to and from the log.
/// </item>
/// </list>
/// Both callbacks run through <c>PostConfigure</c>, before anything has serialized, and Chronicle
/// then <i>copies</i> its options while preserving converter order — which is why one insert at the
/// front survives into everything downstream.
/// <para>
/// <b>There is a third instance this cannot reach, and it is worth knowing why.</b>
/// <c>Cratis.Chronicle.Testing</c> materializes projected read models through the process-wide
/// <c>Cratis.Json.Globals.JsonSerializerOptions</c>, which is a lazily built static with no
/// configuration seam. Reaching it early — from a module initializer — does not work: touching it
/// forces <c>DerivedTypes.Instance</c>, which builds Cratis' type universe from the generated
/// discovery providers of whichever assemblies have <i>executed</i> by then. At module-init time that
/// is almost none of them, so the universe comes up half empty and 290 unrelated specs fail with
/// <c>KeyNotFoundException: The given key 'Chronicle.ReadModels' was not present in the dictionary</c>.
/// Loading the assemblies first does not help, because a module initializer runs on first execution
/// rather than on load, and running them explicitly still misses this assembly's own generated
/// provider, whose module initializer is a sibling of the one doing the running. Reaching it late is
/// no better: the options go read-only on first use, so the install would throw or silently no-op
/// depending on which spec happened to run first.
/// </para>
/// <para>
/// A <c>[JsonConverter]</c> attribute on the enum or the property is not a way round it either. It
/// does take precedence over this factory, but it also changes the JSON schema Chronicle generates
/// for the read model, and the projection then writes nothing at all — <c>Weekdays.Weekend</c>, which
/// worked before, comes back as <c>None</c>. Measured, both ways.
/// </para>
/// <para>
/// So a <see cref="FlagsAttribute"/> mask still never travels on an event in this codebase: it is
/// carried as an <see cref="int"/> concept — <c>ChoreSchedule</c>, <c>Calendar.RepeatDays</c> — which is what
/// makes the round trip provable in a spec. This converter is what keeps the <i>commands</i> honest,
/// where the enum stays because that is the ergonomic shape for a parent ticking boxes.
/// </para>
/// </remarks>
public static class VardeJsonSerialization
{
    /// <summary>
    /// Adds the flags-enum converter ahead of everything already registered.
    /// </summary>
    /// <param name="options">The options to add to.</param>
    /// <returns>The same options, for continuation.</returns>
    /// <remarks>
    /// <b>Inserted at the front, and that is not cosmetic.</b> System.Text.Json resolves a converter
    /// by walking <see cref="JsonSerializerOptions.Converters"/> in order and taking the first whose
    /// <c>CanConvert</c> answers true. Cratis' <c>EnumConverterFactory</c> claims every enum, so
    /// appending would put this behind it and change nothing at all — silently, with the specs still
    /// red and no error to explain why. Copying options preserves the order, which is what makes one
    /// insert here survive the several <c>new JsonSerializerOptions(existing)</c> copies Cratis makes
    /// downstream.
    /// <para>
    /// Idempotent, because both call sites can reach the same instance and adding to options that
    /// have already served a serialization throws.
    /// </para>
    /// </remarks>
    public static JsonSerializerOptions WithFlagsEnums(this JsonSerializerOptions options)
    {
        if (options.Converters.Any(converter => converter is FlagsEnumConverters))
        {
            return options;
        }

        options.Converters.Insert(0, new FlagsEnumConverters());
        return options;
    }
}
