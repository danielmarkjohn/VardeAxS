# D6 — Always on the latest dependencies, Cratis first

> **Status:** DECIDED 2026-08-06
> **Owner:** Owner   ·   **Enforced by:** **not verified — nothing enforces it.** There is no
> `.github/dependabot.yml`, no `renovate.json`, no `dotnet list package --outdated` or `yarn
> outdated` step in `.github/workflows/build.yml`, and no spec that reads a version. The mutation
> that would settle it: pin `Meziantou.Analyzer` back to 2.0.219 in `Directory.Packages.props` and
> run `dotnet build -c Debug`, `-c Release` and `dotnet test`. All three stay green. This decision is
> held by the owner, by review, and by
> [`../backlog/DEPENDENCY-UPGRADE.md`](../backlog/DEPENDENCY-UPGRADE.md) staying open.
> **Raised by:** the owner, directly. Recorded verbatim in
> [`../backlog/DEPENDENCY-UPGRADE.md`](../backlog/DEPENDENCY-UPGRADE.md): *"we always want to be on
> the latest"*, especially Cratis

> ⚠️ **The eleven words quoted above are the whole contemporaneous record of this decision.** No
> discussion, no alternative considered, no scope statement survives. The Decision below is the
> [index](README.md) row plus that quotation. **Everything in *Why it's needed*, *Reason* and
> *Scope* is reconstructed** from what the directive has since cost and bought, measured and written
> up in [`../backlog/DEPENDENCY-UPGRADE.md`](../backlog/DEPENDENCY-UPGRADE.md) on 2026-08-10. That
> record is evidence of how the rule behaves in practice; it is not evidence of why it was made.

## Decision needed

Does this repository track the newest published version of everything it depends on, or does it pin
and upgrade when there is a reason?

## Why it's needed

*Reconstructed.* Two things about this project make the ordinary answer — pin, and upgrade when
something forces you to — fit badly.

**Cratis is not a dependency here, it is the architecture.** Arc generates the command and query
proxies; Chronicle *is* the event store. A version of either that this repository has never run
against is a version the whole app is untested on, and the gap does not stay small: Arc's Chronicle
floor moves with each Arc release (21.0.0 → 16.16.0, 21.1.0 → 16.20.0, 21.2.0 → 16.20.0), so falling
behind on one pins the other. Two majors of drift is not two upgrades, it is one upgrade with two
unknowns in it.

**Nothing has ever run live.** [`../backlog/NEVER-RUN-LIVE.md`](../backlog/NEVER-RUN-LIVE.md) is the
record. While that is true, an upgrade costs a build and a spec run; once it is false, an upgrade
costs a migration and a household whose data is in the old shape. The same argument
[`../backlog/RENAME-TO-VARDE.md`](../backlog/RENAME-TO-VARDE.md) makes about the event store name —
*"every day this waits, the rename gets marginally more expensive"* — applies to every stored event
shape a dependency controls.

## Decision

**Every dependency tracks its latest published version, and Cratis is the one that matters most.**

An upgrade is not a task that needs justifying. Staying behind is.

## Reason

*Reconstructed. The directive itself gave no reasons; these are the ones the measured record
supports.*

**Batching upgrades is what makes them dangerous, and currency is what unbatches them.** The
2026-08-10 pass moved nine packages, four of them across a major, *"each package moved and gated one
at a time"* — and produced seven findings, six trivially fixed. That is the shape a current
repository gets: a diagnostic at a time, each attributable to one change. The Cratis half of the same
pass is the counter-example and it is the whole argument: **Chronicle 16.20.0 alone failed 420 of
1225 specs**, on one root cause, because Arc 21.0.0's test shim predated a method Chronicle added.
Two packages that had to move together, and could not, because they had been allowed to sit at
versions that no longer agreed.

**The analyzers are a second reason and they are not incidental.** The gate here is zero warnings on
both configurations, so every analyzer major is a free audit of code nobody has re-read. The same
pass is honest about what that audit found: *"No new diagnostic revealed a defect. That one would
have created one"* — the single suppression, IDE0032, wanting `MemberStanding`'s backing fields
folded into auto-properties, which would have deleted the null-normalisation the type's own
`<remarks>` spends a paragraph forbidding. Currency buys the audit; the zero-warning gate is what
makes the audit answerable rather than noise.

**Why "Cratis first" is in the ruling rather than implied.** Cratis is the dependency whose upgrade
cannot be validated by the gates this project trusts. `DEPENDENCY-UPGRADE.md` states it as a warning
to whoever picks the work up: *"both builds were green and zero-warning through every failing
combination, so **the build gate is worthless as a signal here**."* The 34 remaining failures cluster
in `Rewards/Claim` and `PayOut` — the money slices — and only a running kernel can say whether the
harness changed or the behaviour did. Naming Cratis in the decision is what stops it being treated as
the easy item in a list of nine.

**The tradeoff, stated honestly.** This rule buys unknown breakage on somebody else's release
schedule, in a solo project with no CI gate to hide behind and no staging environment. It is
defensible today mostly because nothing has run live; the day a household's history is in the store,
"always latest" and "never lose the family's data" start to pull against each other, and this
decision does not say which wins. That question is genuinely open.

## Scope

Every package this repository resolves — .NET through `Directory.Packages.props`, npm through
`Source/Varde/package.json` and the root workspace.

⚠️ **The Cratis version is stated in six places and they must agree**, which
[`../backlog/DEPENDENCY-UPGRADE.md`](../backlog/DEPENDENCY-UPGRADE.md) found the hard way:
`Directory.Packages.props`, `docker-compose.yml`, `deploy/docker-compose.yml`,
`Source/Varde/package.json` (the npm `@cratis/arc*` release is the same release as the NuGet one, and
*"this coupling is written down nowhere"*), `deploy/README.md`, and the version quoted in prose in
the root README.

**Not in scope, deliberately:** automated upgrade PRs. Neither `dependabot.yml` nor `renovate.json`
exists, and adding one to a repository where the build gate cannot see the failure mode
(`DEPENDENCY-UPGRADE.md`, *"only the spec run caught it"*) would produce green PRs that break the
money slices. The upgrade is a measured pass with a spec run behind it, not a merge.

**Done-when for the open half** lives in
[`../backlog/DEPENDENCY-UPGRADE.md`](../backlog/DEPENDENCY-UPGRADE.md) and is not restated here.
