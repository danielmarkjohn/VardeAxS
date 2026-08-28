# An event with no end time says it ends at midnight

**Status:** fixed 2026-08-28. **Found:** 2026-08-11, by scheduling one through the app's own sheet.

**Evidence:** `occurrenceTimeFor` now recognises the backend's unset-time sentinel, its regression
spec sends a real start with an unset end, and the complete backend and frontend gates pass.

## What a person sees

Open `/house/calendar`, tap **«Sett opp noe»**, fill in a title and a start time, leave **«Slutter»**
empty, save. The week draws:

> **Tur til biblioteket**  `16:30–00:00`  ·  Aktivitet  ·  Hele huset

A trip to the library that finishes at midnight. Nothing was typed into the end field; the reader is
being told a fact nobody entered.

Reproduced through the UI, not the API — that distinction matters here, because the first attempt at
this used `curl` and passing the sentinel explicitly is not evidence that the form does. It does.

## Why

Three correct-looking steps compose into it.

1. `scheduleEventState.ts:189` sends `endsAt: undefined` when the field is blank — right.
2. `Occurrence.cs:147` resolves that to `TimeOfDay.NotSet`, which is `TimeOnly.MinValue`, i.e.
   **00:00** — right, and the same sentinel the whole module uses.
3. `calendarState.ts:335` decides which of three shapes to draw:

   ```ts
   const end = clockPartsFor(occurrence.endsAt);
   if (!end || (end.hour === start.hour && end.minute === start.minute)) {
       return { kind: 'at', start };            // "fra 16:30"
   }
   return { kind: 'range', start, end };        // "16:30–00:00"
   ```

**The probe for "no end" is `end === start`, and that only holds when the start is also 00:00.** The
`<remarks>` above it say exactly what was meant — *"An end equal to the start is the unset end rather
than a zero-length appointment"* — so the intent was to catch the unset end and the test chosen
catches a different thing. Any event with a real start time and no end falls straight through to
`range`.

⚠️ It is invisible on the all-day path, which is why it has survived: an all-day entry has
`startsAt` at the sentinel too, so `end === start` holds and «Hele dagen» draws correctly. The seed
has no timed event without an end, so no screenshot ever showed it either.

## The fix, and the thing to be careful about

Compare against the sentinel rather than against the start — the same way `isAllDay` is *read* rather
than inferred two lines above, and for the identical reason: `00:00` is both a real time somebody
might mean and the marker for "not set", and only one of those two questions can be answered by
looking at the value.

⚠️ **Do not fix it by treating a 00:00 end as absent unconditionally** without deciding what a
household that genuinely writes «22:00–00:00» should get. That is a real thing to write down, and it
is the one entry the naive fix silently rewrites.

`for_calendarState/when_saying_when_an_entry_is_on/` is where the spec goes; it currently has no case
for a start with no end, which is why the suite is green over this.
