# Nothing in this codebase has ever run

🔴 **Read this before trusting any claim about this project.**

## What is actually true

Every verification to date is **gate-verified**: it compiles with zero warnings in Debug and Release,
and the spec suite passes. That is a real signal and it is not nothing.

**It is not the same claim as "it works."** As of this record:

- No stack has been booted. `docker compose up` has never been run here.
- No command has been executed against a real Chronicle kernel — every spec runs against
  `Cratis.Chronicle.Testing`'s in-memory harness, which substitutes the sink, storage, lifecycle,
  observers, partitions, replay and the event context.
- No browser has loaded a page. The frontend has been installed but never built or served.
- No projection has been materialized into a real MongoDB.
- No authentication cookie has ever been minted by a running server.

## Why this matters more here than usual

The harness substitutes exactly the layer where this application's interesting behaviour lives. That
is not hypothetical: **a defect was found this session that exists only in the harness** — a
`[ChildrenFrom]` collection stays empty when the same event feeds a root-level `[AddFrom]`, which was
traced to the test harness's key resolution and does not appear to affect the kernel. The inverse is
just as possible, and would be worse: a harness-green projection that is broken live.

A gate-green change that has never run live is a hypothesis with good evidence.

**Done when:** the stack boots, a member is added, that member signs in through the real cookie
pipeline, a chore is defined and completed, the board reflects it, and the payout queue shows the
debt — all against a real Chronicle and a real MongoDB, observed in a browser.

**Verify by:** `docker compose up -d`, `dotnet run --project Source/Varde/Varde.csproj`,
`yarn dev` in `Source/Varde`, then walk that path by hand and record what actually happened.

**Size by:** no slices. This is verification, not construction — but expect it to *produce* slices,
because first live runs always do.
