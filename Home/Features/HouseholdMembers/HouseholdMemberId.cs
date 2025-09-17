

namespace Home.Features.HouseholdMembers;

public record HouseholdMemberId(Guid Value) : ConceptAs<Guid>(Value)
{
    public static implicit operator Guid(HouseholdMemberId id) => id.Value;
    public static implicit operator HouseholdMemberId(Guid value) => new(value);
    public static implicit operator EventSourceId(HouseholdMemberId id) => new(id.Value.ToString());

    public static HouseholdMemberId New() => new(Guid.NewGuid());
}
