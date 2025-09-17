

namespace Home.Features.Tasks;

public record TaskName(string Value) : ConceptAs<string>(Value)
{
    public static implicit operator string(TaskName taskName) => taskName.Value;
    public static implicit operator TaskName(string value) => new(value);
}