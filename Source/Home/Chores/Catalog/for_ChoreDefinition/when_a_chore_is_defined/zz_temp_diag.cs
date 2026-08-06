#if DEBUG
using System.Text.Json;
using Cratis.Json;
using Home.Chores.Define;
using Home.Progression;

namespace Home.Chores.Catalog.for_ChoreDefinition.when_a_chore_is_defined;

public class zz_temp_diag : Specification
{
    string _readModelJson = null!;
    string _eventJson = null!;
    ChoreDefinition _roundTripped = null!;

    void Because()
    {
        var definition = new ChoreDefinition(
            ChoreId.New(),
            "Ta ut søpla",
            ChoreKind.Plikt,
            Level.Start,
            RewardAmount.Nothing,
            new ExperiencePoints(10),
            Weekdays.Monday | Weekdays.Wednesday,
            MemberId.New());

        _readModelJson = JsonSerializer.Serialize(definition, Globals.JsonSerializerOptions);
        _roundTripped = JsonSerializer.Deserialize<ChoreDefinition>(_readModelJson, Globals.JsonSerializerOptions)!;
        _eventJson = JsonSerializer.Serialize(
            new ChoreDefined(
                "Ta ut søpla",
                ChoreKind.Plikt,
                Level.Start,
                RewardAmount.Nothing,
                new ExperiencePoints(10),
                Weekdays.Monday | Weekdays.Wednesday,
                MemberId.New()),
            Globals.JsonSerializerOptions);
    }

    [Fact] void diag() =>
        Assert.Fail($"READMODEL={_readModelJson}\nEVENT={_eventJson}\nROUNDTRIP={_roundTripped.Schedule}");
}
#endif
