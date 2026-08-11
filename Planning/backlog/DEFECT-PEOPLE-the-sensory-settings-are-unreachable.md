# Nine of the twelve member preferences are set by nothing and read by nothing

🟠 **The shape this project keeps producing, at four times the scale of anything else in the standing
audit.** Not a broken rule — a rule built carefully, validated, specced, proxied, and wired to no
control and no consumer.

Found 2026-08-11 by the accessibility pass —
[`../agent-reports/2026-08-11-can-everyone-actually-use-it.md`](../agent-reports/2026-08-11-can-everyone-actually-use-it.md).
⚠️ Established by reading and grepping; nothing here was verified by running the app.

## What exists

`Source/Varde/Household/Members/Preferences/Preferences.cs` implements
[`../design/NEURODIVERGENCE.md`](../design/NEURODIVERGENCE.md) §3.12 **essentially in full**: twelve
dimensions, with validation, a generated proxy, and a spec guaranteeing that saving one never resets
the others.

| Dimension | Has a control? | Honoured by anything? |
|---|---|---|
| `ShowLevels`, `ShowStreak`, `ShowLockedWork` | ✅ `MemberPreferencesView` | ✅ `Board.cs`, and now `boardChrome` |
| `ShowComingSoon` | ❌ | ✅ `Board.cs` |
| `Steps` | ❌ no control | ✅ **`Board.cs`, since 2026-08-11** — `StepVisibility.Never` means the steps never leave the server, so "off" is an absence rather than a filter applied in the browser |
| `Celebration` · `Motion` · `Palette` · `TimeDisplay` · `StepTicking` · `BoardOrder` · `BoardCap` | ❌ **nothing** | ❌ **nothing** |

`MemberPreferencesView.tsx` switches over a `GameSetting` union of exactly three.

## Why this one is worse than the others in the audit

The three that shipped are about the *game* — levels, streak, locked work. D11 made those declinable
and that mattered. **The nine that did not ship are the sensory ones**, and they are the app's entire
answer to a bad day:

- `Motion: Reduced` — for someone who cannot take the celebration today.
- `Celebration: Quiet` / `Still` — same, one step further.
- `Palette: LowStimulus` — for a day when the colour is too much.
- `BoardCap` — for a day when six cards is four too many.

So the member who most needs to turn the app down is the one member who cannot. And the failure is
invisible from every angle an agent checks: the slice is built, the specs pass, the proxy exists, and
the read model round-trips.

⚠️ **Theme, surface and language are device-scoped** (`DesignSystem/useTheme`, `Locales/useLocale`),
which is right for a shared tablet and makes this worse rather than better: **one wall tablet with
four people currently has no per-person presentation control at all.** The per-member layer exists
in the model and reaches no pixel.

## The thing to get right when building it

⚠️ **A switch for a setting nothing honours is a promise the app quietly breaks.** That is the rule
the D11 work followed when it shipped three switches rather than twelve, and it was the correct call
then. The corollary is that **each dimension must be wired to its consumer in the same change** —
control and honouring together, or neither.

⚠️ `Set` replaces the whole record, so any new control must read the other eleven back and re-send
them untouched. `MemberPreferencesView` already does this and there is a spec pinning it.

⚠️ `Motion: Reduced` must compose with the OS setting rather than fight it. `tokens.css` already has
a `prefers-reduced-motion` block that flattens every animation to 1 ms; a per-member preference is an
*additional* reason to reduce, never a way to re-enable what the OS turned off.

⚠️ **`Steps` gained a consumer before it gained a control**, which is the mirror of the failure this
record is about and is not obviously better. A member for whom five lines are five demands still has
no way to say so; what changed is that the machinery now sits behind the switch, so building the
switch is a locale key and a row rather than a feature.

⚠️ **`StepTicking` may belong in the removed column rather than the unbuilt one.** There is no tick
command and no tick event, deliberately — that absence is what keeps steps from gating completion —
so there is nothing for the preference to switch on, and there should not be.

**Done when:** every dimension in `MemberPreferences` either has a control that reaches it and a
consumer that honours it, or is removed from the read model with a note saying why. Twelve settings
where three work is worse than three settings.

**Verify by:** for each dimension, name the control and the consuming component, and change the value
in a browser to watch the surface change. ⚠️ **Not by grep** — the three that work and the nine that
do not are indistinguishable in the C#, which is the whole reason this went unnoticed.

**Size by:** no slices, no events, no commands. The model is already complete. This is a settings
screen and nine consumers, and the consumers are the work.

## What is not verified

- Nobody has run the app to confirm the nine are inert; the claim rests on a grep for each dimension
  across every `.tsx` and `.cs` outside `Preferences/`.
- Whether `NEURODIVERGENCE.md` §3.12 still wants all twelve. It was written before D11 ruled on the
  declinable game, and the two may now overlap.
