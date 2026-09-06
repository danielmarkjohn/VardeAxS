// The Cratis meta-package ships its own global usings (Cratis.Arc.*, Cratis.Chronicle.*,
// Cratis.Concepts, FluentValidation), so only what it does not cover is declared here.
global using System.Reactive.Linq;
global using System.Reactive.Subjects;
global using Cratis.Arc.Validation;
global using Cratis.Monads;
global using Varde.Common;
global using Varde.Household;

// The generated <Module>Messages accessors (see the EmbeddedResource block in Varde.csproj). Global
// so a validator can reach ChoresMessages.SomeKey with no using of its own — localization must be
// the path of least resistance, or the next hardcoded literal is one keystroke cheaper than the
// localized one.
global using Varde.Resources;
#if DEBUG

// Debug-only: the host doubles as the xUnit test assembly (see Source/Directory.Build.props).
// These usings are why a spec file needs almost no using directives of its own.

// pi-lens-ignore: lsp:CS0234
global using Cratis.Arc.Chronicle.Testing.Commands;

// pi-lens-ignore: lsp:CS0234
global using Cratis.Arc.Testing.Commands;

// pi-lens-ignore: lsp:CS0234
global using Cratis.Chronicle.Testing;

// pi-lens-ignore: lsp:CS0234
global using Cratis.Chronicle.Testing.EventSequences;

// pi-lens-ignore: lsp:CS0234
global using Cratis.Chronicle.Testing.ReadModels;

// pi-lens-ignore: lsp:CS0234
global using Cratis.Specifications;

// pi-lens-ignore: lsp:CS0246
global using NSubstitute;
global using Varde.given;

// pi-lens-ignore: lsp:CS0246
global using Xunit;
#endif
