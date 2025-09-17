

namespace Home.Features.Chores;

public record ChoreId(Guid Value) : ConceptAs<Guid>(Value)
{
    public static implicit operator Guid(ChoreId id) => id.Value;
    public static implicit operator ChoreId(Guid value) => new(value);
    public static implicit operator EventSourceId(ChoreId id) => new(id.Value.ToString());

    public static ChoreId New() => new(Guid.NewGuid());
}
