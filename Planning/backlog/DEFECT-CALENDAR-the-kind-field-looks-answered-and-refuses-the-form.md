# The kind field looks answered, and refuses the form

**Status:** fixed 2026-08-28. **Found:** 2026-08-11, while driving the schedule sheet for something else.

**Evidence:** the form now renders `none` as the explicit «Velg én…» / “Choose one…” placeholder,
marks the field required, and names that field in the localized refusal. The complete frontend gates
pass.

## What a person sees

Open `/house/calendar` → **«Sett opp noe»**. The **«Hva slags ting»** field reads **«Hendelse»**.
Fill in a title and a day, tap **«Sett den opp»**, and the sheet stays open with:

> Si hva slags ting det er

The field the message is about is the one already showing a word. Nothing marks it as the problem,
and nothing about «Hendelse» reads as an empty state — it is exactly the sort of word the other seven
options are.

## Why

`ScheduleEventSheet.tsx:204`:

```tsx
const kindOptions = [
    { value: 'none' as const, label: strings.calendar.nav.event },   // ← "Hendelse"
    ...choosableEventKinds.map(kind => ({ value: kind, label: eventKindText(kind) })),
];
```

`EventKind.none` is given a label, and the label is borrowed from **`calendar.nav.event`** — the
navigation word for the event-detail screen. `no/calendar.ts` has a `kind:` block holding the seven
real ones (`Time`, `Skole`, `Aktivitet`, `Bursdag`, `Fri`, `Tur`, `Påminnelse`), and **«Hendelse» is
not in it** — it is a heading, reused as a value.

So the placeholder is dressed as a choice, `ScheduleValidator` refuses `none`, and the two are
individually correct.

⚠️ This is the shape [`react.md`](../../.ai/rules/react.md) records as *"a default that is
indistinguishable from a real, ordinary answer"* — arriving on an input rather than on a query. The
existing table lists four query defaults that read as ordinary answers; this is the same failure on
the way in. Worth adding there once fixed.

## What changed

The first candidate won: the unset value remains so the household must choose the kind, but it is now
drawn as a placeholder rather than dressed as an ordinary answer. The two candidates considered were:

- **Make it read as unset** — a placeholder that is not a noun («Velg …»), so the field looks unanswered
  because it is. Smallest change; keeps the refusal.
- **Drop `none` from the options entirely** and default to a real kind. Removes the refusal altogether,
  at the cost of the app picking a kind nobody chose — which is a claim about somebody's day, and this
  codebase is careful about those.

Either way, name the field in the refusal. «Si hva slags ting det er» does not say which control is
being talked about, and on a sheet of eleven fields that is most of the work of fixing it.

⚠️ Note what nearly hid this: the sheet was driven by a script that set the native `<select>`, and
PrimeReact's real list is an overlay whose hidden select carries **one** option. The dump therefore
read `none=Hendelse` and looked like a complete option list. Picking through the overlay the way a
person does is what produced the refusal — a synthetic value set on the hidden element would have
reported a filled field and a working form.
