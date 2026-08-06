# HTTPS on the LAN is a prerequisite for a whole class of capability, and the manifest is a stub

🟠 **`index.html` says "Installable PWA: the wall tablet runs this full-screen with no browser UI."
The manifest behind that sentence is 452 bytes, names the app "Home", and carries one icon — and
whether *anything* in this class works at all hangs on a per-device certificate-trust step whose
consequences are written down nowhere.**

## What it is

Two things that look separate and are one thing.

### The manifest promises more than it delivers

`Source/Varde/public/manifest.webmanifest`, in full, is `name`/`short_name` `"Home"`, a description,
`start_url`, `scope`, `display: standalone`, `orientation: any`, two colours and **one icon**:
`/favicon.png`, declared `"sizes": "any"`, `"purpose": "any"`. The file is 328×328 RGB PNG.

Four concrete defects:

1. **It says "Home".** So do `apple-mobile-web-app-title` and `<title>` in `.frontend/index.html`.
   The product is Varde ([D9](../Decisions/README.md)); the icon installed on a phone's home screen
   would be labelled with the old name. This is rename residue and it belongs on the same sweep as
   [`RENAME-TO-VARDE.md`](RENAME-TO-VARDE.md) — but the manifest lives in `public/`, is not a `.cs`
   file, and `scripts/rename-to-varde.sh` should be checked to see whether it reaches it.
2. **`"sizes": "any"` on a raster PNG misdescribes the asset.** `any` is the honest declaration for a
   scalable icon. A 328×328 bitmap has exactly one size and should say so, alongside the 192 and 512
   entries every install surface actually wants.
3. **No maskable icon.** With only `purpose: "any"`, Android's adaptive-icon masking has to letterbox
   or crop a square bitmap into whatever shape the launcher uses. A `purpose: "maskable"` variant
   with the artwork inside the safe zone is the difference between an icon and a shrunken icon in a
   white circle.
4. **Both manifest colours are the light palette.** `background_color` and `theme_color` are
   `#F4F6FC`. `index.html` correctly declares *two* `theme-color` values behind
   `prefers-color-scheme` media queries — the manifest has no such mechanism, so the splash screen
   on an installed dark-mode device is white. On an application whose design system boots the
   palette before React's first render specifically so *"nothing ever paints in the wrong palette
   and then corrects itself"*, a white flash at 06:50 in a dark kitchen is the one place that care
   leaks.

### And none of it works without HTTPS — including things nobody has counted

Chrome's install criteria require HTTPS (<https://web.dev/articles/install-criteria>). So does the
Screen Wake Lock API, which is `[SecureContext]` in the W3C specification
(<https://www.w3.org/TR/screen-wake-lock/>). So do service workers, `navigator.storage.persist()`,
and push.

**A private LAN address over plain HTTP is not a secure context.** The W3C algorithm grants
potential trustworthiness to `127.0.0.0/8`, `::1/128` and `localhost`, and to nothing else without
TLS — there is no RFC 1918 carve-out anywhere in it
(<https://w3c.github.io/webappsec-secure-contexts/>,
<https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts>). So:

| How the app is reached | Secure context? | Install / wake lock / service worker |
|---|---|---|
| `http://localhost:5000` — `dotnet run`, same machine | **yes** | works |
| `http://192.168.1.x:5000` — a phone, during development | **no** | silently unavailable |
| `https://home.local` via Caddy `tls internal`, **root trusted on the device** | yes | works |
| `https://home.local`, root **not** trusted | no — the browser refuses or warns | nothing works |

`deploy/Caddyfile` already states the trust step: *"Browsers will warn until that root is trusted on
each device — install `/data/caddy/pki/authorities/local/root.crt` once per device."* What it does
not say — and what nothing in the repository says — is that skipping it does not merely produce a
warning a parent can click through. It removes the entire secure-context capability class, and it
removes it *silently*: an install prompt that never appears and a wake lock that never engages look
exactly like features that were never built.

The Caddyfile's own VARIANT 2 (Tailscale-issued Let's Encrypt certificates for a `*.ts.net` name) is
the better answer for exactly this reason — *"no root CA to distribute to every phone in the house,
and no browser warnings"* — and it is commented out with the honest note *"Verify the mount before
relying on this."* Verifying it is probably the single highest-value hour in this record.

## Why it earns its place on this deployment

**Because the kiosk requirement is a functional one, not a cosmetic one.** `index.html` sets
`viewport-fit=cover` *"so the kiosk board can reach the physical edges of a wall-mounted tablet"*,
and `PageShell` renders a `kiosk` variant. A tablet showing browser chrome, a URL bar and a tab
strip is a smaller board with a URL bar a seven-year-old can tap. Standalone display is how the
device stops being a browser.

**Because installing is what makes client-side state survive on iOS.** WebKit's tracking-prevention
policy deletes *"all of a website's script-writable storage after seven days of Safari use without
user interaction on the site"* — and explicitly exempts home-screen web apps, which *"maintain their
own usage counter and are not expected to experience data deletion under this policy"*
(<https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/>,
<https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>).
Any future offline queue, cached shell or remembered preference on a parent's iPhone is durable in
an installed app and evictable in a tab. That single fact decides whether
[`IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md`](IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md) is
even buildable on half the household's devices.

**And because iOS does not read `display`.** Apple's own configuration documentation specifies the
proprietary `apple-mobile-web-app-capable` meta tag for standalone mode and never mentions the web
app manifest
(<https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html>).
`index.html` already carries it, alongside `mobile-web-app-capable`, the status-bar style and an
apple-touch-icon — that part is correct and was clearly done deliberately. It is worth saying so,
because a "simplification" that deletes the Apple meta tags in favour of the manifest would break
installation on every iPhone in the house and pass every gate.

## What it touches

`Source/Varde/public/manifest.webmanifest`, `Source/Varde/public/` icons,
`.frontend/index.html`, `deploy/Caddyfile`, `deploy/README.md`, and
`scripts/rename-to-varde.sh` if it does not already reach the manifest.

**Done when:** the manifest names Varde, carries 192, 512 and a maskable icon with correct `sizes`,
and its colours match the palette the device is actually in as closely as a single value can; the
app installs to the home screen on one Android phone and one iPhone in the house and opens
full-screen; and `deploy/README.md` states the trust step *and what is lost by skipping it*, with
the Tailscale-certificate variant either verified and promoted or explicitly ruled out.

**Verify by:** on a real phone on the LAN — install the app, open it, and confirm no browser chrome.
Then `navigator.wakeLock !== undefined` and `window.isSecureContext === true` in the device's
console, from the installed app, against the deployed hostname. Both must be true; on
`http://<lan-ip>:5000` both must be false, which is the negative control that proves the check is
measuring the right thing.

**Size by:** no slices. One JSON file, two or three icon assets, one `index.html` title, one README
section, and — separately, and it is the real work — verifying the Tailscale certificate path.

## What would make it a bad idea

**Adding a service worker as part of this.** Installability no longer requires one — Chrome's
current criteria page does not mention service workers or a `fetch` handler at all
(<https://web.dev/articles/install-criteria>) — and a caching service worker introduces a whole
class of "the app is showing yesterday's bundle" failure that a household cannot debug. Whether one
is worth having is a separate question with a separate answer; see
[`IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md`](IDEA-PLATFORM-a-dropped-tap-is-simply-lost.md).

**Chasing a PWA audit score.** The reason to do this is that the wall tablet needs to be full-screen
and iOS needs to stop evicting storage. Splash screens, shortcuts, share targets and protocol
handlers are a checklist for a product with users to acquire; this one has three.

**Uncommenting VARIANT 3 to get a "real" certificate.** Publishing the household to the internet to
avoid installing a root CA on four devices trades the entire threat model for a convenience. The
Caddyfile already says so in capitals; do not let a certificate warning be the thing that overturns
it.
