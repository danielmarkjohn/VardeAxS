# Cross-module search does not earn its place, and probably never will

🔵 **Filed as a refusal, so the next pass does not re-derive it.** There is no search anywhere in
Varde. That is correct, and this record exists because "add search" is the single most reflexive
suggestion a multi-module app attracts.

## What it is

The idea: one field at the top of the shell that searches chores, dishes, list items, tasks,
calendar entries, routines and rewards at once, and lands you on the thing you meant. Backed by a
composed query over the read models, or — the version that gets suggested next — a MongoDB Atlas
Search index or an embedded Lucene.

## Why it does not earn its place here

**Because the corpus fits on one screen.** The seeded household — which is deliberately a plausible
household, not a minimal one — is the entire searchable universe:

| Module | Rows | Where the number comes from |
|---|---|---|
| Chores | 9 | `Development/README.md`, the unlock-ladder table |
| Rewards | 5 | the catalogue table |
| Kitchen | 6 dishes | the dish list |
| Planning | 2 lists (9 lines total), 4 tasks | the Planning section |
| Calendar | 7 entries over a fortnight | the Calendar section |
| Routines | 2, of six and five steps | the Routines section |

Forty-something nameable things, most of them visible on the screen that owns them. Search is a
tool for a corpus a person cannot hold in their head or scroll past. This household's corpus is
smaller than the reward catalogue of a mobile game, and every one of those rows was typed in by
somebody who lives there.

**Because the two-language rule makes it worse than useless at this size.** Content is Norwegian
("Vaske bilen", "Tømme oppvaskmaskinen", "Fiskegrateng") while the chrome is whichever language the
member picked, and Norwegian has definite forms suffixed rather than prefixed — *bil* / *bilen*,
*rom* / *rommet*. Substring matching over nine chores will miss the one the parent typed the plain
form of, which is the only failure a search of nine items can even have. Making that work means
stemming, which means a Norwegian analyzer, which means an index, which means a second store to
keep consistent with the projections — on a home server, for forty rows.

**Because the primary user is seven and cannot spell the thing she is looking for.** The board is
already the answer to "what can I do": nine cards, three of them locked teasers, sorted. A search
field on a child's screen is a text input that returns nothing, which reads to her as the app being
broken.

**Because the real request underneath it is usually different.** "I can't find the chore I made" is
a navigation problem in `Chores/Catalog`; "what did Emily do last week" is a history view;
"is fiskegrateng already planned" is `Kitchen/Planner`. Each of those is a better screen in the
module that owns it, and each is specifiable. A search box is what gets built when nobody wants to
decide which of the three it was.

## The one thing that might be true instead

Filtering *within* a module, where the list already exists and already has an owner — the chore
catalogue when it grows past a screen, the dish registry once a household has a year of meals in
it. That is a client-side `filter` over data the screen already holds, in the slice's own state
module, specced under `for_<name>State/`. It is not search, it needs no index, and it costs
nothing. `Components/Select.tsx` already carries the same instinct: *"Show a search box above the
option list — use above ~10 options."*

**Done when:** nothing is built, and this refusal carries a row in the index so the question is
answered in one read — [`README.md`](../README.md) rule 1, a row plus a pointer.

**Verify by:** the absence itself. If a future pass wants to overturn it, the falsifiable trigger is
below — measure it rather than arguing about it.

**Size by:** no slices.

## What would make it a bad idea — the trigger that overturns this

Three conditions, and the first is the honest one:

1. **A module's list stops fitting on a screen and in-module filtering has already been built and
   is not enough.** The candidate is Kitchen — a household that registers dishes for two years
   accumulates real volume, and `Kitchen/Registry` is the one read model whose row count is
   unbounded by anything a parent maintains by hand.
2. Somebody in the household says out loud that they could not find something. Once. That is a
   better signal than any of the reasoning above, and it costs nothing to wait for.
3. It can be done as a composed query over existing read models with `readModels.GetInstances<T>()`
   and no new index. The moment the answer requires Atlas Search, an embedded Lucene, or a second
   datastore to keep in step with the projections, the cost has left household scale — and a
   managed search service is off the table for the same reason the rest of the platform is:
   this box has no internet exposure, and the LAN-only alternative (an in-process index rebuilt on
   every reprojection) is another thing to get wrong at 22:00.
