

namespace Home.Features.Chores;

public record ChoreName(string Value) : ConceptAs<string>(Value)
{
    public static implicit operator string(ChoreName choreName) => choreName.Value;
    public static implicit operator ChoreName(string value) => new(value);
}