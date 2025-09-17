

namespace Home.Features.Tasks;

public record TaskId(Guid Value) : ConceptAs<Guid>(Value)
{
    public static implicit operator Guid(TaskId id) => id.Value;
    public static implicit operator TaskId(Guid value) => new(value);
    public static implicit operator EventSourceId(TaskId id) => new(id.Value.ToString());

    public static TaskId New() => new(Guid.NewGuid());
}
