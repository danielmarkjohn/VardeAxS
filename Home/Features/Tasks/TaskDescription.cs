// Copyright (c) Cratis. All rights reserved.
// Licensed under the MIT license. See LICENSE file in the project root for full license information.

namespace Home.Features.Tasks;

public record TaskDescription(string Value) : ConceptAs<string>(Value)
{
    public static implicit operator string(TaskDescription taskDescription) => taskDescription.Value;
    public static implicit operator TaskDescription(string value) => new(value);
}