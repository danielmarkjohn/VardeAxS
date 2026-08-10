# A production Varde served a blank page to every device

✅ **Found and fixed 2026-08-10. Measured in Production mode, not reasoned about.**

🔴 while it stood: the household could not load the application **at all**, on any device, and every
signal the operator had available said the deployment was healthy.

## What happened

`GET /` in `ASPNETCORE_ENVIRONMENT=Production` answered:

```
HTTP/1.1 401 Unauthorized
Content-Length: 0
```

Not just the root. Measured, unauthenticated, against a real running app:

| Request | Before | After |
|---|---|---|
| `GET /` | **401**, empty body | 200, 2810 B `text/html` |
| `GET /house/today` | **401** | 200 |
| `GET /manifest.webmanifest` | **401** | 200 |
| `GET /favicon.png` | **401** | 200 |
| `GET /assets/index-*.js` | **401** | 200 |
| `GET /assets/style-*.css` | **401** | 200 |
| `GET /health/ready` | 204 | 204 |
| `GET /api/identity/me` | 200 | 200 |

So the container reported `Up`, the health probe returned 204, Chronicle and Mongo were fine — and
the tablet showed nothing. There was no way to reach the member picker, and therefore no way for
anybody to sign in, ever.

## The cause

`Program.cs:84-88` installs a fallback authorization policy outside Development:

```csharp
if (!builder.Environment.IsDevelopment())
{
    builder.Services.AddAuthorizationBuilder()
        .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
}
```

That is correct and deliberate — a command or query that forgets its `[Roles]` is denied rather than
silently public. But `UseDefaultFiles()` and `UseStaticFiles()` sat **below** `UseAuthorization()`,
and `MapFallbackToFile("/index.html")` carried no `.AllowAnonymous()`. The fallback policy therefore
applied to the SPA shell and to every static asset.

## Why every gate missed it

**The fallback policy is installed *only* outside Development, and every live run this project had
ever done was Development.** All 19 `smoke.sh` checks, all three browser sessions, `browser-check.mjs`,
the seeded stack — every one of them ran in the single configuration where this code path does not
exist. The 1225 backend specs never construct an HTTP pipeline at all.

This is a wider hole than the defect: **every security-relevant difference between Development and
Production was untested by construction.**

## The fix, and why it weakens nothing

Two changes in `Program.cs`:

1. `UseDefaultFiles()` and `UseStaticFiles()` moved **above** `UseRouting()`, so the built frontend is
   served before authorization runs.
2. `.AllowAnonymous()` on `MapFallbackToFile`, because `UseDefaultFiles` rewrites `/` but not a deep
   route — a typed URL or a restored browser tab at `/house/today` takes a different path.

`index.html` is a shell carrying no household data. Every command and query behind it keeps its own
`[Roles]`, and the gate asserts that: with the fix in place, the parent payout queue and the chore
catalogue **still** refuse a signed-out caller with 401, while `/api/identity/me` still answers so
sign-in can begin.

## Both halves proven necessary, separately

| Mutation | Result |
|---|---|
| Drop `.AllowAnonymous()`, keep the ordering | `/` passes; **`/house/today`, `/parent/chores`, `/rewards` all 401** — a restored tab lands on a blank page |
| Keep `.AllowAnonymous()`, move static files back below `UseAuthorization` | HTML routes pass; **every asset 401s** — the shell loads and stays blank |

Each mutation was reverted by hand-editing the line back, never by `git checkout`.

## The standing guard

**`scripts/production-reachability.sh`** — 12 checks, and the first gate in this repository that runs
the app in the configuration the household will actually use. It needs no Docker, no Chronicle and no
MongoDB, because whether the shell is served is decided before any read model is touched, so it runs
anywhere the repository builds.

It asserts the shell loads *and carries `#root`* (a 200 carrying an error page would pass a
status-only check), that deep routes resolve, that every asset referenced by the built `index.html`
is reachable, and — the half that matters just as much — that the household's data is **still**
refused to a signed-out caller.

**Verify by:** `bash scripts/production-reachability.sh`. Proven able to fail: both mutations above.

## What is still not verified

- Nothing here ran in a **container**. This was `dotnet run` with `ASPNETCORE_ENVIRONMENT=Production`
  on the host, which exercises the pipeline but not the image, the compose file or Caddy in front.
- No **browser** loaded the fixed production build; the evidence is HTTP status codes and the presence
  of `#root` in the body.
- Chronicle and MongoDB were **not running** during these measurements. That is deliberate — it
  isolates the pipeline — but it means the fixed app has not been shown to reach a working household
  in Production mode.
