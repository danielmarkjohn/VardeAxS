# No gate had ever rendered a component — one browser path, not a suite

✅ **Largely discharged: `node scripts/browser-check.mjs` exists**, is listed in
[`../../.ai/rules/general.md`](../../.ai/rules/general.md) as one of the three gates that run the
application, and has since been the deciding instrument several times — it is what settled the kiosk
padding measurement and what proved the `/house/*` door as Emily rather than by reading. 🟡 **What
survives** is this record's real argument: it is not part of the phase workflow, so nothing *makes*
anyone run it, and the record's own closing warning applies to itself — *"discharged by one person
looking once, and then it silently rots."*

⚠️ **Two numbers and one word below have expired.** The `.tsx` count was **52** and is **126**; the
transport is **Server-Sent Events**, not the websocket this record names four times; and "no gate has
ever rendered a component" was true when filed and is not now. Corrected where it changes the
argument and left where it does not.

🟠 **`scripts/smoke.sh` closed the gap between "the specs pass" and "the application works". It left
a second gap exactly the same shape, one layer up, and the pieces sitting in it are the ones this
repository's own comments call load-bearing.**

## What it is

Five gates exist and each one is honest about what it covers:

| Gate | Runs | Cannot see |
|---|---|---|
| `dotnet build -c Debug` / `-c Release` | the compiler | behaviour |
| `dotnet test` | ~980 backend specs against `Cratis.Chronicle.Testing` | the kernel, the projections, the wire |
| `yarn compile` · `lint` · `test` · `build` | `tsc`, eslint, ~141 Vitest specs, the bundler | anything rendered |
| `scripts/smoke.sh` | a real stack, a real cookie, real projections, over HTTP | anything a browser does |

The frontend specs are deliberately narrow, and correctly so —
[specs.md](../../.ai/rules/specs.md) says *"Spec the state module, not the component… A view that
only renders its props does not need a spec."* `boardState.ts`, `choresPageState.ts`,
`payoutQueueState.ts` and the parsing half of `identityApi.ts` hold the decisions and are pure. That
judgement is right and this record does not reopen it.

The consequence, though, is that of 52 `.tsx` files in `Source/Varde`, **none has ever been
rendered by anything.** And the specific things that live only in the rendered page are not
cosmetic:

- **The CSS layer order.** `.frontend/index.html` carries
  `@layer properties, theme, base, components, utilities, primereact;` as an inline `<style>` with a
  comment reading *"⚠ LOAD-BEARING, AND IT MUST STAY THE FIRST THING IN `<head>`"* and a stated
  failure mode of *"preflight wipes every button, input and dialog in the app."* Nothing checks it.
  `yarn build` succeeds either way.
- **`resolve.dedupe`.** `vite.config.ts` pins `@cratis/fundamentals` because *"two copies of
  `@cratis/fundamentals` produce two `Guid` class identities, which silently breaks `Guid` command
  serialization."* Every command in this app carries a `Guid`. Only a command dispatched from a real
  bundle in a real browser can catch that.
- **The observable queries.** Ten slices return `ISubject`, which Arc serves over **Server-Sent
  Events** — ⚠️ this record said *websocket* throughout; the server offers both and the client picks
  SSE, see [`../agent-reports/2026-08-11-when-the-lan-goes-down.md`](../agent-reports/2026-08-11-when-the-lan-goes-down.md)
  §1.1. `scripts/smoke.sh` says so in its own comments — over plain HTTP `AllMembers` answers
  `isReady:false` with null data, which is why the script reads member ids out of Mongo instead.
  **The streaming path is exercised by no gate in the phase workflow**, and it is the path the member
  picker — the first screen anybody sees — depends on.
- **`app.MapFallbackToFile("/index.html")`**, `UseDefaultFiles`, `UseStaticFiles`, and whether the
  Vite bundle in `wwwroot` is actually the thing served. The Dockerfile's `!**/out/**/wwwroot`
  re-include in `/.dockerignore` exists because getting this wrong ships *a backend with no UI*, and
  the only symptom is a blank page.
- **`httpHeadersCallback`**, the language toggle, and whether flipping it really changes what the
  next command sends — the reason it is a callback rather than a captured value.
- **The identity round trip through a browser's own cookie jar**, including the `SameSite=Lax`,
  `HttpOnly` cookie that `App.tsx` waits on before painting anything.

[`NEVER-RUN-LIVE.md`](NEVER-RUN-LIVE.md) records this as an observation — nobody has looked at a
page. This record is about the *durable gate*, which is a different thing: the observation can be
discharged by one person looking once, and then it silently rots.

## Why it earns its place on this deployment

Because of the lesson this project already paid for. The duplicate-completion defect survived three
"fixed" reports and a green suite of 986 specs, and the reason is written down in `smoke.sh`'s own
header: *"a spec drives the validator with a read model the spec itself placed there… Both of those
were wrong at once while all 986 specs stayed green."* The fix was not a better spec. It was a gate
one layer out, running the real thing.

The same argument applies unchanged one layer further out. The frontend's specs drive pure functions
with data the spec placed there. Everything between those functions and a child's finger — the
bundle, the cascade, the proxy, the SSE hub, the cookie — is covered by nothing the phase workflow
runs.

Because this is a solo project with no reviewer. A blank white page after a deploy is the one
failure that stops the household using the app completely, and the person who finds it is the child
at 07:10.

And because the cost is genuinely small. Playwright is an end-to-end framework
(<https://playwright.dev/docs/intro>) with a `webServer` option that starts a local server before
the tests run and a `baseURL` for relative navigation
(<https://playwright.dev/docs/test-webserver>). Headless Chromium needs no display — Playwright's CI
guidance says *"On Linux agents, headed execution requires Xvfb to be installed"*
(<https://playwright.dev/docs/ci>), which is a statement about headed mode and therefore an
inference about headless; worth confirming rather than assuming.

## What it touches

A new `.frontend/` sibling config (the dot directory rule applies — no glob may pick it up as app
code), `package.json`, `.github/workflows/build.yml`, and `scripts/` if it is driven the same way
`smoke.sh` is.

## The shape worth building

**One path. The one nobody has ever seen**, taken verbatim from
[`SESSION_HANDOVER.md`](../SESSION_HANDOVER.md) §9.3:

> pick Emily, see the board, complete a chore, watch the XP move, find it in the parent payout queue

Against the same running stack `scripts/smoke.sh` already assumes, with the same seeded household.
Six assertions, not sixty:

1. the member picker paints and lists three avatars — proves the streaming query, the bundle and the
   cascade all worked
2. tapping Emily and entering `1234` signs in — proves the cookie round trip
3. the board shows chores with visible, styled cards — a screenshot on failure is the whole
   diagnosis for the layer-order defect
4. tapping a chore is accepted and the card moves to *Done today* — proves `Guid` serialization
   through the real proxy
5. the level or experience figure on the header changes — proves the refetch pair
6. signing in as Pappa, the payout queue shows Emily's debt

**And prove it can fail before trusting it**, exactly as `smoke.sh` was: delete the `@layer` line
from `index.html`, watch assertion 3 go red with a screenshot showing unstyled chrome, then put the
line back by hand. Never `git checkout` to undo it.

**Done when:** one Playwright spec runs that path against a seeded stack and passes, it has been
demonstrated to fail for the right reason, and `deploy/README.md` or the root README says how to run
it.

**Verify by:** the mutation above. A second, sharper one: remove `@cratis/fundamentals` from
`resolve.dedupe` in `vite.config.ts`, rebuild, and see whether assertion 4 goes red — if it does not,
that pin's stated justification is unverified and worth recording as such.

**Size by:** no slices. One config file, one spec file, one CI job. If it grows past one spec file
before the first one has ever gone red, it is growing wrong.

## What would make it a bad idea

**Building a component-test layer instead.** jsdom plus a rendering library would let every one of
the components be asserted — 52 when this was written, 126 now, which only sharpens the point — and
it would catch **none** of the six things listed above: not the cascade (no real CSS engine), not the
bundle (no bundler), not the SSE hub, not the cookie, not the proxy against a real server, not
`MapFallbackToFile`. ⚠️ And jsdom is worse than inert here: `checkVisibility()` answers `true` for a
`display:none` subtree, which has already produced a green spec for a filter that did not exist. It would test the layer that
[specs.md](../../.ai/rules/specs.md) already argues does not need testing, at the cost of a whole
second testing idiom to maintain, and it would feel like progress.

**Growing a suite.** A per-screen e2e for eleven modules on a household app is a maintenance job
with no maintainer. The value here is concentrated almost entirely in the *first* assertion that a
page renders at all; everything after that has sharply diminishing returns against the pure state
specs that already exist.

**Wiring it into `yarn test`.** It needs a running stack, Mongo, Chronicle and a seeded household.
Making the fast gate depend on all that turns a four-second feedback loop into a two-minute one and
the first response will be to stop running it. It belongs beside `scripts/smoke.sh` — a deliberate
act, run before a deploy — not inside the loop.

**Checking browsers into the repo.** `npx playwright install chromium` pulls a few hundred megabytes.
One browser, installed on demand, never committed, and CI caches it or does not.
