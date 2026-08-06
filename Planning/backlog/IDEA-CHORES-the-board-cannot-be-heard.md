# The board cannot be heard, and the one user who most needs to hear it is the one it was built for

🟡 **Every word in this app has to be read.** There is no `speechSynthesis` call anywhere in
`Source/Varde` — verified by grep across `.ts`, `.tsx` and `.cs`. Add **tap-to-hear** on a chore
card: the member taps a speaker, the card reads itself out in the member's language, once, because
she asked.

## What it is

A small speaker control on `ChoreCard`, and on nothing else to begin with. Tapping it speaks one
sentence built from strings the app already has:

> «Vaske bilen. Oppdrag. Femten kroner.»
> *"Vaske bilen. Oppdrag. Fifteen kroner."*

Mechanically this is the Web Speech API — `speechSynthesis.speak(new SpeechSynthesisUtterance(...))`
with `lang` set from `useLocale()`. It runs entirely in the browser on the tablet, needs no server,
no account, no network and no new dependency, and it degrades to a hidden control when
`speechSynthesis.getVoices()` offers nothing for `nb-NO`. **That last part is the real engineering
risk and is not a detail** — Norwegian voice availability differs by platform and by browser, and a
speaker button that produces silence is worse than no button on a screen a child is learning to
trust.

**Three hard constraints, all of them about not turning help into an interruption:**

| Constraint | Because |
|---|---|
| **Member-initiated only.** Nothing is ever spoken on load, on navigation, on completion or on a timer. | `NEURODIVERGENCE.md` §6.6 closes app-initiated interruption as decided-no. To a monotropic person an uninvited noise is not a nudge, it is the destruction of a state that costs as much to rebuild as it cost to enter. A board that starts talking when you walk past it is the same defect with a speaker. |
| **Sound stays off by default at the app level, and this is not sound.** `NEURODIVERGENCE.md` §3.12 lists "sound off" as everyone's default. Speech-on-demand is a control, not an ambience. | The distinction is who pressed it. |
| **It reads what is on the card, never anything else.** No encouragement, no praise, no "well done", no reminders. | `DECIDED-D3` and the informational/controlling praise split in Deci, Koestner & Ryan (2001): informational praise +0.66, controlling praise −0.44, and for children verbal praise was +0.11 and **not significant** (<https://www.selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf>). A talking app that praises is the worst version of this feature. |

## Why it earns its place

**The concrete situation.** It is Tuesday, Emily is at the tablet, and one card says «Legge klær i
kurven». She can decode it in about four seconds with effort. She does not, because there are five
other cards and she is seven, so she taps the one she recognises and walks off. The chore was not
declined and was not refused — it was **not read**, and the app has no way to tell the difference,
because non-completion is deliberately a non-event here ([D10](../Decisions/DECIDED-D10-a-decline-is-free.md)).

The unusual thing about this feature is the **prior-art gap**, which the existing research already
established: the survey of ~45 products in
[`../agent-reports/a9beb3ccd97fb6cdd.md`](../agent-reports/a9beb3ccd97fb6cdd.md) §1 found text-to-speech
shipped in essentially one product in the category — the open-source OpenChore, for ages ≤7 — and
recorded Common Sense's whole note on the leading commercial competitor as *"pre-readers need
assistance."* That report calls it *"the single most under-considered constraint in this market."*
A household LAN app that reads its own cards aloud costs about eighty lines of TypeScript and is a
thing the paid competition does not do.

**And it is not only for the child.** The same control is what makes the board usable to somebody
whose hands are wet, who is across the kitchen, or who uses a screen reader — `react.md` already
requires a real `<main>`, ordered headings and an accessible name on every icon-only control, so the
accessibility spine is there. W3C's COGA guidance (<https://www.w3.org/TR/coga-usable/>) is the
applicable standard and asks for exactly this pairing: text *plus* an alternative modality, not text
replaced by one.

## What it touches

| Rule | Consistent? |
|---|---|
| [D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md) | Yes — provided the utterance is descriptive. The moment it says «Flink jente!» it has become app-issued praise, which §3.12 of `NEURODIVERGENCE.md` lists as never-configurable-because-never-wanted. |
| [D5](../Decisions/README.md) — localization from day one | **This is the sharp edge.** The utterance must be composed from `Locales/*/chores.ts` through `format(...)`, with the `lang` attribute following `useLocale()`. A hardcoded Norwegian sentence in a component is exactly the defect `localization.md` and `Resources/for_messageParity/` exist to catch, and `react/jsx-no-literals` will not catch it, because it is a string in a call rather than a literal between tags. |
| [D10](../Decisions/DECIDED-D10-a-decline-is-free.md) — «Ikke i dag» is free | Yes. Speech must also read the decline control, or the one escape hatch on the card is the one thing that stays unreadable. |
| [D11](../Decisions/DECIDED-D11-the-streak-defaults-off.md) — default on what is a record, off what is a demand | The speaker button is neither: it is a control that does nothing until pressed. It is **visible by default and silent by default**, which is the only reading consistent with that rule. |
| `domain.md` — Plikt and Oppdrag stay untranslated | Yes, and it matters here: the utterance says «Oppdrag» in both languages, so the English voice will pronounce a Norwegian word. That is correct and is the same trade the written UI already makes. |

## Which module and which slices

**Chores** — and this one is unusual in that it needs **no backend slice at all**.

| Where | Type | What changes |
|---|---|---|
| `Components/ChoreCard.tsx` | design system | an optional speaker control, `child`-sized per `react.md` |
| `Components/speech.ts` *(new)* | design system | a thin wrapper: voice selection, availability probe, cancel-before-speak, no-op when unsupported |
| `Chores/Board/boardState.ts` | pure state module | **the sentence is composed here, not in the view.** `react.md` pushes every "what the data means" decision into the state module precisely so it can be specced without a DOM, and "what does this card say out loud" is that kind of decision |
| `Household/Members/Preferences/Set` | state change | *optional* — a `ReadAloud` preference if the control turns out to be clutter for the adults, the same way `ShowLockedWork` already differs by role |

No new events. No projection. If the preference field is added it is one more `bool` on
`MemberPresentationSet` and `MemberPreferences`, and the `Default(...)` factory is where the
role-dependent choice would be stated — with the reasoning in its `<remarks>`, as `ShowStreak`'s is.

## What is owed

**Done when:** tapping the speaker on a chore card speaks that card's title, kind and value in the
language the app is currently in; nothing is ever spoken without a tap; the control is absent rather
than broken where no voice exists for the current language; and the spoken sentence comes from the
locale trees.

**Verify by:**
- `Source/Varde/Chores/Board/for_boardState/when_reading_a_card_aloud/` — `and_it_is_an_oppdrag`,
  `and_it_is_a_plikt` (says no amount at all, per the `ChoreCard` rule that a Plikt omits the money
  row entirely rather than showing `0 kr`), `and_it_is_locked`. Pure functions, no DOM.
- `Source/Varde/Locales/for_localeKeyParity/` already fails on a key present in one tree and not the
  other; the new keys are covered for free.
- **A mutation, not a grep:** hardcode the Norwegian utterance in the component and confirm a spec
  goes red. If none does, the sentence is not being composed where this record says it is, and the
  first English-speaking guest at the kitchen tablet is what discovers it.
- Live: `NEVER-RUN-LIVE.md` applies with extra force. Voice availability cannot be verified in
  `vitest` — `speechSynthesis` is not in jsdom — so **the availability probe is gate-unverifiable by
  construction** and has to be checked on the actual tablet.

**Size by:** no backend slice. One new design-system module, one changed component, one changed
state module, locale keys in two trees. Optionally one changed preference field, which would make it
one changed state-change slice as well.

## What would make this a bad idea

- **A kitchen is loud and a tablet speaker is bad.** If the utterance is inaudible over a dishwasher,
  the control is a button that appears to do nothing, which is the single worst outcome for a
  seven-year-old's trust in a screen.
- **Voice quality on `nb-NO` may simply be poor.** A robotic mispronunciation of «oppvaskmaskinen»
  is funny once and then it is the thing the feature is known for. This is not knowable from here
  and is the reason the live check is listed as load-bearing rather than as a formality.
- **It can quietly become the app talking.** Every increment is reasonable: read the card, then read
  the level-up, then read the empty state, then read it on load "so she notices". The end state is an
  appliance that speaks unbidden in a kitchen, which §6.6 rules out. The constraint that holds the
  line is *member-initiated only*, and it is a convention, not a mechanism — nothing in the type
  system prevents an `useEffect` from calling `speak()`.
- **It may be solving yesterday's problem.** Reading fluency at this age changes over months. A
  feature justified by "she cannot read the board" should be expected to become unnecessary, and
  that is a success — but it means the effort is best spent now or not at all.
