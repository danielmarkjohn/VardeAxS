#if DEBUG
using System.Text.Json;
using Cratis.Json;
using Varde.Chores;
using Varde.Kitchen;

namespace Varde.Serialization.for_VardeJsonSerialization.when_reading_a_flag_combination_nobody_declared;

// The guard on the mechanism Program.cs relies on. Arc and Chronicle each build a JsonSerializerOptions
// and add Cratis' EnumConverterFactory to it; this rebuilds that shape and asserts that WithFlagsEnums
// wins against it. The ordering is the whole trick — System.Text.Json takes the first converter whose
// CanConvert answers true, so appending instead of inserting would change nothing and say nothing.
//
// Every value below is a combination nobody declared, which is the only kind that ever failed:
//   Monday | Wednesday   = 5    ("ta ut søpla på mandager og onsdager")
//   Beef | Shellfish     = 20   (surf and turf)
//   Everyday | Weekend   = 3
// Each threw "Unable to convert \"n\" to Enum \"...\". Value is not defined." before this existed.
public class and_the_options_are_configured_the_way_cratis_configures_them : Specification
{
    JsonSerializerOptions _options = null!;

    void Establish()
    {
        _options = new JsonSerializerOptions();
        _options.Converters.Add(new EnumConverterFactory());
        _options.WithFlagsEnums();
    }

    T RoundTrip<T>(T value) =>
        JsonSerializer.Deserialize<T>(JsonSerializer.Serialize(value, _options), _options)!;

    [Fact] void should_bring_back_a_chore_scheduled_on_mondays_and_wednesdays() =>
        Assert.Equal(
            Weekdays.Monday | Weekdays.Wednesday,
            RoundTrip(Weekdays.Monday | Weekdays.Wednesday));

    [Fact] void should_bring_back_a_dish_built_on_both_beef_and_shellfish() =>
        Assert.Equal(
            MainIngredient.Beef | MainIngredient.Shellfish,
            RoundTrip(MainIngredient.Beef | MainIngredient.Shellfish));

    [Fact] void should_bring_back_a_dish_that_suits_both_weekdays_and_weekends() =>
        Assert.Equal(
            Occasion.Everyday | Occasion.Weekend,
            RoundTrip(Occasion.Everyday | Occasion.Weekend));

    [Fact] void should_still_bring_back_a_combination_that_does_have_a_name() =>
        Assert.Equal(Weekdays.SchoolDays, RoundTrip(Weekdays.SchoolDays));

    // The wire format is a plain number, byte for byte what Cratis writes. Everything already in the
    // event log depends on that, and so does every generated TypeScript proxy, which types a flags
    // enum as a number.
    [Fact] void should_write_the_mask_as_a_number() =>
        Assert.Equal("5", JsonSerializer.Serialize(Weekdays.Monday | Weekdays.Wednesday, _options));

    // A name, and the comma-separated list .NET writes for a composite, are both still read — a
    // hand-edited document or a client that sends names keeps working.
    [Fact] void should_still_read_a_combination_written_out_in_words() =>
        Assert.Equal(
            Weekdays.Monday | Weekdays.Wednesday,
            JsonSerializer.Deserialize<Weekdays>("\"Monday, Wednesday\"", _options));

    // A plain enum keeps Cratis' behaviour untouched, including its rejection of a value no member
    // has: there every legitimate value is declared, so IsDefined is a real guard rather than a bug.
    [Fact] void should_leave_a_plain_enum_to_cratis() =>
        Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<ChoreKind>("99", _options));
}
#endif
