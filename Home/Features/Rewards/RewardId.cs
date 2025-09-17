using Home.Features.Tasks;

namespace Home.Features.Rewards;

public record RewardId(Guid Value) : ConceptAs<Guid>(Value)
{
    public static implicit operator Guid(RewardId id) => id.Value;
    public static implicit operator RewardId(Guid value) => new(value);
    public static implicit operator EventSourceId(RewardId id) => new(id.Value.ToString());

    public static TaskId New() => new(Guid.NewGuid());
}
