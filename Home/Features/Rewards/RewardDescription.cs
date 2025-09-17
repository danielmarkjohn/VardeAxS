

namespace Home.Features.Rewards;

public record RewardDescription(string Value) : ConceptAs<string>(Value)
{
    public static implicit operator string(RewardDescription value) => value.Value;
    public static implicit operator RewardDescription(string value) => new(value);
}