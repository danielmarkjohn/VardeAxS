# Bring every dependency to latest — Cratis first

> Open backlog record, filed 2026-08-06. Owner directive: *"we always want to be on the latest"*,
> especially Cratis.

**Blocked on nothing.** Deliberately deferred until the concurrent build agents land — see *Why not
now* below.

## Measured drift

`dotnet list HomeApp.slnx package --outdated`, run 2026-08-06 against nuget.org:

| Package | Pinned | Latest | Risk |
|---|---|---|---|
| `Cratis` (+ `.Arc.MongoDB`, `.Arc.ProxyGenerator.Build`, `.Arc.Testing`, `.Arc.Chronicle.Testing`, `.CodeAnalysis`) | 21.0.0 | **21.0.1** | patch — low |
| `Cratis.Chronicle.CodeAnalysis`, `Cratis.Chronicle.Testing` | 16.17.0 | **16.19.1** | two minors — regenerates proxies, may add analyzer rules |
| `Microsoft.AspNetCore.OpenApi` | 10.0.0 | 10.0.10 | patch — low |
| `Roslynator.Analyzers` | 4.14.0 | 4.15.0 | minor — may add warnings |
| `xunit.runner.visualstudio` | 3.1.4 | 3.1.5 | patch — low |
| `Meziantou.Analyzer` | 2.0.219 | **3.0.139** | **major** — expect new warnings |
| `Microsoft.CodeAnalysis.CSharp.CodeStyle` | 4.14.0 | **5.6.0** | **major** — expect new warnings |
| `Microsoft.CodeAnalysis.NetAnalyzers` | 9.0.0 | **10.0.302** | **major** — expect new warnings |
| `Microsoft.NET.Test.SDK` | 17.14.1 | **18.8.1** | **major** — test host change |
| `NSubstitute` | 5.3.0 | **6.0.0** | **major** — used by the spec fakes |

## Why not now

Six agents were mid-build when this was measured. A package bump forces a restore and a full
rebuild for every one of them, and the resulting failures surface inside *their* diffs — so each
agent would spend its budget debugging a change it did not make, and report a red gate that is not
about its own work. The upgrade is cheap; attributing the fallout is not.

## Why the analyzer majors are the real work

Four majors land on a repo with a **zero-warning gate**. Meziantou 2→3, NetAnalyzers 9→10 and
CodeStyle 4→5 each add rules, so the expected outcome is a green build turning amber on rules that
were never evaluated before. That is the upgrade doing its job — but it wants a focused pass where
each new warning is read and either fixed or suppressed with a stated reason, not a scramble.

⚠️ **`Cratis.Chronicle` must move in lockstep with the container tag** in `docker-compose.yml`
(currently `cratis/chronicle:16.17.0-development`) and with `CratisChronicleVersion` in
`Directory.Packages.props`. The client and the kernel negotiate wire shapes; a drifted pair fails in
ways that read as domain bugs. The compose file already carries that note — honour it.

**Done when:** every row above is at Latest, `docker-compose.yml`'s Chronicle tag matches
`CratisChronicleVersion`, and both `dotnet build -c Debug -t:Rebuild` and `-c Release` report
`0 Warning(s) 0 Error(s)`.

**Verify by:** `dotnet list HomeApp.slnx package --outdated` prints no rows, then both build gates.

**Size by:** no slices. A `Directory.Packages.props` edit, a compose tag, and however many analyzer
findings the majors surface.
