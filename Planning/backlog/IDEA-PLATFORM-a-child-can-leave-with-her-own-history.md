# A member can be exported, and her stream already contains everything she needs

🟡 **Not a compliance feature and it should not be argued as one.** This app records ten years of a
child's life in a database in her parents' house. She should be able to take it with her, and it
turns out the model already made that nearly free.

## What it is

One endpoint that produces a file containing everything Varde knows about one member, in a form a
person can read without this application.

There is nothing like it today. There is no export, no download, no report and no way to see a
member's history at all beyond the aggregate figures on `MemberProfile` — level, streak, totals,
what is owed. Every one of the 42 completions the seeder writes for Emily is in the store and none
of them is reachable through any surface.

## Why the model has already done the hard part

[slice.md invariant 5](../../.ai/rules/slice.md) requires an event to copy what the fact was worth
at the time: *"`ChoreCompleted` carries the title, kind, reward and level as they stood that day."*
It exists so re-pricing a chore next month cannot rewrite what a child was told she earned last
Tuesday — and the side effect is that **a member's stream is self-contained.**

An export of Emily needs no join to `ChoreDefinition`, which lives on the chore's stream and belongs
to whoever defined it. It needs no join to another member. `MemberCompletionLog` is already a
per-member read model holding every completion with its title, date, experience, reward and the
level she stood at. `MemberStanding` holds the totals. The two are keyed on her `MemberId`, which is
her Chronicle stream. The export is a read, of one key, of read models that already exist.

The one thing that must never be in it is also already structurally separated: `MemberCredential`
carries the PIN verifier and has **no query method at all**, which is the whole mechanism keeping it
off the wire ([slice.md invariant 10](../../.ai/rules/slice.md),
`Household/Members/Credentials/Credentials.cs`). Adding a query method there to "complete" the
export would silently publish the household's credentials. It must not be touched.

## Why it earns its place on this deployment

Because of the time horizon. This is not an app a family uses for a season; it is a self-hosted
system with a permanent, append-only ledger, and the primary user is seven. In ten years the store
holds roughly nine thousand entries about a person who by then is old enough to want them, and the
machine holding them is a box in her parents' house that she does not administer.

Because the alternative is `mongosh`. Today, "can I have my chore history" is answered by a parent
learning enough MongoDB to query a Chronicle-managed database and hand-shaping the result. That is
not a feature gap, it is the absence of any answer at all.

Because the app is deliberately unable to lose things and equally unable to hand them over. Nothing
can decrease ([D3](../Decisions/DECIDED-D3-no-punishments-scores-or-leaderboards.md)); there is no
member removal in 47 event types; the household record is permanent by construction. A system that
keeps everything forever and emits nothing is a one-way valve, and that is a design property worth
noticing before it is ten years old rather than after.

## The legal argument does not exist here, and that is worth knowing before someone reaches for it

There is a right to data portability in EU law and it does not reach this application. GDPR Article
2(2)(c) is explicit that *"This Regulation does not apply to the processing of personal data … by a
natural person in the course of a purely personal or household activity"*
(<https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32016R0679>), so Article 20's right
to receive one's data *"in a structured, commonly used and machine-readable format"* never engages.
Norway restates the exemption independently and slightly more broadly —
*personopplysningsloven* § 2 excludes processing by a natural person *"som ledd i rent personlige
eller familiemessige aktiviteter"*
(<https://lovdata.no/dokument/NL/lov/2018-06-15-38/KAPITTEL_2>).

**So this is a choice, not an obligation, and the case has to stand on its own.** It does. But the
consequence is that nobody will ever be made to build it, which is exactly the class of item that
gets deferred forever and then costs a schema archaeology project. Note also what the exemption does
*not* do: it says nothing about whether the household should hold ten years of a person's history
without giving her a way to read it. That question is unregulated, not answered.

Nothing found in Datatilsynet's published guidance addresses a parent recording data about their own
child at home; do not cite one.

## What it touches

A new `Source/Varde/Household/Members/Export/` slice or plain endpoint, `Program.cs` if it is a
plain endpoint, and the locale trees for whatever prose the file carries.

## The shape worth building

**A plain minimal-API endpoint, not an Arc query** — and there is a worked precedent for exactly
this reasoning in the tree. `Calendar/Ics/IcsEndpoints.cs` is a plain endpoint rather than a query
because *"a generated query endpoint answers JSON inside Arc's envelope"* and the client needs a
content type and a file. An export has the same problem: it is a download, not a screen.

**Two files in one archive, and the second one is the point:**

- `completions.csv` — one row per completion: date, chore title, kind, experience, kroner, level at
  the time. Openable in anything, forever, by anyone.
- `history.html` — the same data as a page a person would actually read. Her level over time, the
  streak she held, what she earned and what was settled. Localized, from the same `Locales/` trees
  as the app, because a Norwegian household should get a Norwegian document.

**Authorization:** `[Roles]` for the floor plus the ownership rule
([slice.md invariant 17](../../.ai/rules/slice.md)) —
`session.Is(memberId) || session.IsParent`. A child may export herself; a parent may export a child;
nobody may export a sibling.

**Done when:** a signed-in member can download an archive of her own history, a parent can download
a child's, a child cannot download a sibling's, and the archive contains no PIN verifier and no
other member's data.

**Verify by:** live, against a seeded stack — sign in as Emily, download, open the CSV and count the
rows against `MemberCompletionLog.completions` in Mongo; then sign in as Emily and request Pappa's
export and confirm a refusal with a localized message. Then grep the archive for `pinHash` and for
Mamma's and Pappa's names and find nothing. And the mutation: add a query method to
`MemberCredential` and confirm a spec goes red — if none does, that invariant is unguarded and this
record has found a second thing.

**Size by:** one slice (endpoint + composition + specs), no new events, no new read models, no
projection changes.

## What would make it a bad idea

**Exporting the raw event stream.** It is the version that is trivially easy — the stream is right
there — and it is useless. Forty-seven event type names in this project's internal vocabulary,
`MemberPresentationSet` and `RewardSettled` and `StepRevelation`, is a file that answers no question
a human has. Worse, it is a shape that invites re-import, and re-import into an event-sourced store
with kernel-enforced uniqueness constraints is a genuinely hard problem this household does not
have.

**Building a data-portability subsystem.** Scheduled exports, a retention policy, a per-module
opt-in matrix, an export of the whole household. One endpoint, one member, one archive, on demand.

**Putting a download button on a child's board.** The board is the screen for doing today's chores;
[UX](../design/UX.md) and the whole `kiosk` surface are built around a seven-year-old standing at a
tablet. This belongs on a settings or profile surface, reached deliberately.

**Doing it before there is anything to export.** With a Development seed the file is 42 rows of
Norwegian chore names. The argument above is entirely about a store with years in it — which is also
the argument for building the endpoint while it is cheap and the model is still self-contained,
rather than after someone has "helpfully" removed the denormalised title from `ChoreCompleted`.
