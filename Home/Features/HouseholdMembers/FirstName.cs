// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Home.Features.HouseholdMembers;

public record FirstName(string Value) : ConceptAs<string>(Value)
{
    public static implicit operator string(FirstName firstName) => firstName.Value;
    public static implicit operator FirstName(string value) => new(value);
}
public record LastName(string Value) : ConceptAs<string>(Value)
{
    public static implicit operator string(LastName firstName) => firstName.Value;
    public static implicit operator LastName(string value) => new(value);
}
public record Birthday(DateOnly Value) : ConceptAs<DateOnly>(Value)
{
    public static implicit operator DateOnly(Birthday birthday) => birthday.Value;
    public static implicit operator Birthday(DateOnly value) => new(value);
}

public enum HouseholdMemberRole
{
    None = 0,
    Parent = 1,
    Child = 2
}