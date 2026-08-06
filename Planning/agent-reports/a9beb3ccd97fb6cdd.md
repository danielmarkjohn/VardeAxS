# Agent report `a9beb3ccd97fb6cdd`

> Extracted from the subagent transcript at checkpoint time.
> **Task opened with:** You are doing PRODUCT RESEARCH & IDEATION for a self-hosted family organization app. No codebase investigation needed — use web research and product thinking.  THE CONTEXT: A software developer (Norwe…

---

Search budget is exhausted, but the Vipps mechanism is confirmed on the load-bearing points. I have what I need.

---

# HomeApp: product research & design report

**Scope note:** two deep research legs (prior art across ~45 products; developmental/motivational evidence traced to primary sources) plus a numerical audit of the `Progression` module already in `Source/Home/`. Where I recommend against something you asked for, I say so plainly and give the alternative.

---

## 0. The five decisions that matter

Everything below reduces to these. If you read nothing else:

1. **Split money from the game entirely.** XP/levels drive engagement; kroner runs on a bounded weekly budget that is *mostly unconditional*. Your current model pays 210 kr/week at level 1 — 7× the Norwegian norm for a 7-year-old.
2. **Invert the diminishing-returns mechanic.** Don't pay *less* for the same job as she levels. Have levels *unlock better-paying jobs*. Same RPG feel, opposite emotional valence, and it fixes a structural trap in your current design.
3. **Never score quality, never deduct.** Binary done/not-done. This is the single strongest finding in the evidence base and your codebase already accidentally enforces it — keep it that way.
4. **Ship if-then routine anchoring ("når jeg er ferdig med frokost, så…").** Best-evidenced mechanic available for this age (g=0.31, N≈13,000, *stronger* in younger children), and essentially no competitor uses it. This is your differentiator.
5. **Introduce Seasons.** A ~12-week arc that resets the level but never the money or the badges. Fixes the deceleration trap, the week-4 novelty cliff, and the return-cost problem in one mechanic.

---

## 1. Prior art — what to steal, what killed them

### The five failure modes that end these apps

Ranked by how often they appear in real user complaints:

**1. The return cost, not the engagement cost.** Every retention failure found is a *reactivation* failure. Habitica: *"I just stop opening the app for weeks. I've come back probably 5 times. Each time I lose my streaks and have to rebuild dailies from zero."* Tody's backlog cliff: away three weeks, everything turns red, the prioritiser becomes an undifferentiated wall of guilt. Finch wins (735,948 iOS ratings, 4.95★, only 7.8% of recent reviews 1–3★) because **its bird cannot regress** — returning after a lapse costs nothing. Habitica, same category, seven years' head start: 3,045 ratings, 4.22★, 39% negative.

**2. Novelty burns out in 2–12 weeks regardless of mechanic depth.** Joon has a two-currency RPG with pets and world unlocks: *"Great theory, kids abandoned after 1 month… I was back in nag mode."* Chorsee explicitly refuses to gamify: *"it's only fun for like a day and then it just gets boring."* **Mechanic depth is not the differentiator.** What survives for years in every wall-tablet report is the *calendar / mental-load* function, not the stars. Plan accordingly (see roadmap).

**3. The parent is the bottleneck and burns out first.** Every product solves cheating via parent approval, converting the app into a second job. The most damning line in the whole corpus, from Joon's own target user: *"As a parent with ADHD, it takes too much focus for me to benefit from."* Grocy's version: *"if I were disciplined enough to keep up with that, I probably wouldn't need an app like Grocy."* HN, self-hosted family dashboard: *"It worked for some time and then we reverted back to everyone yelling at everyone to do it."*

**4. Trust collapses on money and pricing, not features.** Not your problem as a self-hoster — but the *mechanism* is: Greenlight is 4.8★ on iOS and 2.6★ on PissedConsumer. Every severe complaint is a money-movement complaint.

**5. Infrastructure dies underneath the family.** OurHome vanished with no announcement and its name was squatted on the App Store. ChoreMonster fragmented into four apps, all dead. Copper gave one day's notice. KidsChores archived March 2026. **Self-hosting is your moat here** — but it means recurrence bugs are yours to own, and the recurring-task engine is broken in shipping commercial products *right now* (Gimi's weekly chores don't recur; Skylight's *"chores will duplicate unexpectedly"* and *"all tasks being automatically completed"*).

### The mechanics worth stealing, ranked

| Mechanic | From | Why |
|---|---|---|
| **Responsibility vs. Job boolean** | Homey (homeyapp.net) | One flag resolves the entire Norwegian *plikt* vs *oppdrag* debate. Grønseth's sorting test: a job counts if *"vi har, eller kunne, betalt andre til å gjøre det."* **The highest value-per-line-of-code idea in this entire report.** |
| **Monotonic progress / reward-receiver decoupling** | Finch | Bird ages, never starves, never regresses. You do the work, *the bird* gets the adventure — reframes chores as caretaking, not compliance. Explains a 242× ratings advantage over Habitica. |
| **Minutes-as-points** | OurHome | Default point value = duration in minutes. Self-calibrating; parent never adjudicates "what is emptying the dishwasher worth?" |
| **Rotate / Compete / Collaborate** | S'moresUp | Three chore *relationship types* is a far richer primitive than "assign to person." Matters when child #2 arrives. |
| **Stars-instead-of-money currency** | RoosterMoney | Best Trustpilot sentiment in the category (4.7/5, 800+ reviews). Works from age 4. Removes all regulatory surface. |
| **IOU ledger + splits + shortfall tracking** | FamZoo | Best money domain model in existence. Runs with no card, no bank, no regulator. Zero kid-facing surface — that's your opening. |
| **"Just Did It" + Pause + global Relaxed/Standard/Proactive dial** | Tody | Any decay model needs a cheap way to reconcile reality back in, remove a task without deleting it, and re-tune everything at once. |
| **TTS default-on for ages ≤7** | OpenChore (OSS) | *The single most under-considered constraint in this market.* Every commercial product is text-heavy; Common Sense's note on Joon is simply *"pre-readers need assistance."* |
| **Passwordless kid sessions, PIN-gated admin** | OpenChore / HomeHub | HomeHub (1.2k★) is deliberately **no-login** — "trusted home network, zero auth friction." Strongest adoption signal of any self-hosted family app. |
| **Non-monetary rewards as first-class objects** | Kroni (NO) | Screen time beats 30 kr for most 7-year-olds and dodges the *"hva får jeg for det?"* trap Norwegian parents most fear. |
| **Weekly score reset** | Nipto | Direct antidote to the backlog cliff: you can never be permanently behind. |
| **Boosts with an attached note explaining *why*** | RoosterMoney | Turns an ad-hoc bonus into informational feedback rather than a controlling one. |

### The gap nobody has filled

> **No one has shipped a kid-native (6–9), multi-user, positive-only progression system on shared family hardware with a real reward-redemption rail and a proper parent/child permission split.**

Each piece exists in a different product. Skylight is the only product with repeated first-hand evidence of working for *exactly* ages 6–9 — *"my kids are 7 and 8… the ritual of coming home, checking their list, completing the things and checking them off, became a habit"* — but its star ledger is shallow, burns out in a quarter, and it has **no permission model at all**: *"All users have admin privileges. Kids can add random rewards/stars for no reason."* You've already solved that (`MemberRole`, `IMemberSession`).

### Three reference designs

1. **FamZoo** for the ledger model — and it's *exactly the legal shape available to a Norwegian private individual*. Ukelønn.no's own site says the ledger-only design is what kept it outside Finanstilsynet's scope.
2. **Finch** for the motivational model — monotonic, guilt-free, repairable, no leaderboard, no way to cost a friend anything.
3. **ChoreOps** (`ccpk1/ChoreOps`, HA Platinum) for the domain model, **OpenChore** (`liftedkilt/openchore`, MIT, built for a wall-mounted iPad) for the implementation patterns. Read both before you finalise your aggregate boundaries.

### Norwegian specifics you'll want

- **Ukelønn.no** (~6,800 Norwegian families, free, .NET MAUI, ledger-only, magic-link login for kids) and **Kroni.no** are your direct local prior art. Both are **deliberately ledger-only** — no money movement — for regulatory reasons.
- **Amounts:** OBOS/YouGov medians put ages 7–9 at **50 kr/week**; Ukelønn.no's aggregate across ~6,000 families (citing Finans Norge/SIFO) puts 6–8 at **20–30 kr/week**. Real parents on Kvinneguiden land at 20–50 kr, often via *"10 kr per skoletrinn"* or *"5 kr per leveår"*. **Default 30 kr/week with an annual 3–5% uplift baked in** — an amount set in 2022 has lost ~15–20% of purchasing power.
- **The Norwegian norm is decoupled.** DNB/Ipsos: 62% of children 8–19 get lommepenger, but **only 4 in 10 have tasks they must do to get it.** The majority Norwegian practice is ukelønn *not* tied to chores. Silje Sandmæl (DNB) and Hallgeir Kvadsheim are anti-tying; Sparebanken Norge's økonom is pro. Santander's framing is the most useful for product design: *"Begge modeller kan fungere, så lenge rammene er tydelige"* — but money must not be a conduct-regulation tool.
- **BankID is 12+** (uniform across all banks during 2026). Emily has no digital financial identity for five years.
- **But Vipps works under 15** — I verified this directly. Parent adds the child from their own Vipps; the second parent approves by SMS; **no BankID required**; and critically, *"selv om denne funksjonen er skrudd av, kan barnet fortsatt motta penger"* — receiving works even with sending disabled. That is exactly the shape you need for a payout rail.
- **No API path.** Vipps ePayment needs an organisasjonsnummer; PSD2 PIS/AIS needs konsesjon fra Finanstilsynet plus liability insurance. Sbanken's old personal-customer API is gone (merged into DNB May 2023). **Don't architect on automation.** Ledger + manual Vipps confirmation is the correct and only design.

---

## 2. Child development — where your stated design is wrong

I'm going to be direct here because you asked for a real opinion.

### The good news, and it's bigger than you'd expect

The over-justification literature is usually deployed as "never pay kids for chores." That's a misreading. Deci, Koestner & Ryan ran exactly this analysis across 13 studies:

| Task type | Effect of tangible rewards (*d*) |
|---|---|
| **Interesting** tasks | **−0.68** (large undermining) |
| **Dull** tasks | **+0.18** (no undermining, n.s.) |

Their own words: *"rewards do not undermine people's intrinsic motivation for dull tasks because there is little or no intrinsic motivation to be undermined. **But neither do rewards enhance intrinsic motivation for such tasks.**"*

**Emptying the dishwasher is a dull task.** You are not going to destroy a love of dishwashing that never existed. Your app is safer than the pop-science makes it sound — *conditional on the three things below.*

### The three things that would actually cause harm

**(a) Scoring quality.** Performance-contingent rewards where the child doesn't always earn the maximum produced ***d* = −0.88** — the largest undermining effect in the entire meta-analysis, and DKR note the literature *understates* it because most experiments gave everyone top marks. Cerasoli et al. (2014, k=183, N=212,468) independently found incentives predict *quantity* of performance while intrinsic motivation predicts *quality* — and tying incentives directly to performance crowds out the quality driver.

> **Star ratings on chore quality are the most damaging mechanic you could ship, and the most tempting because they look like good product design.**

Your codebase currently *cannot* express this — `RewardAmountValidator` and `ExperiencePointsValidator` both require `>= 0`, and there's no quality field. **Make that a deliberate architectural constraint, not an accident.** Never add a `Quality` concept.

**(b) Response cost / point deduction — this is your "punishments" requirement, and I'd drop it.**

The evidence is unusually clean:
- 2016 token economy meta-analysis (88 phase contrasts, mean ES 0.82): **no moderating effect of including response cost.** It adds nothing.
- Jowett Hirst et al. 2016 (*JABA*): reinforcement and response cost **equally effective**, no consistent preference.
- Iwata & Bailey 1974: equally effective — **but only the reward version increased adult approval comments.** The cost version produced no change in adult behaviour.

That last finding should decide it. In a family app, **the adult's behaviour is at least half the intervention.** Reward systems make you notice good things. Cost systems quietly remove that mechanism while buying you zero efficacy.

Loss aversion is present from age 4–5, so deduction *will* land hard emotionally. "Produces a strong negative feeling" is not "produces learning."

**What to do instead:** the app *reports*, it never *punishes*. "Bordet ble ikke dekket" is a fact the parent can see and act on in person. Mageau et al. (2018) found children rate **logical consequences** as most acceptable, and equally effective as mild punishment for compliance — but children subjected to mild punishment *"tend to obey solely for controlled reasons rather than also for autonomous ones."* Same compliance, worse internalisation.

**(c) Tokenising spontaneous helping.** This is the one place real intrinsic motivation exists and can be destroyed. Warneken & Tomasello (2008): 20-month-olds given a *material reward* for helping subsequently helped **less** than those given praise or nothing. The clinically-reported endpoint is a child who answers every request with *"hva får jeg for det?"* — which is precisely the fear driving the Norwegian anti-payment camp.

> **Design rule: only pre-agreed, listed items can earn anything. No "add a bonus chore" button. No parent-awards-points-on-the-fly. Unprompted help earns nothing in the app and is acknowledged verbally, in person.**

### Two claims to delete from your mental model

- **"Chores at 3–4 predict adult success" (Rossmann).** I traced the primary document. It's a **2002 University of Minnesota extension newsletter** — not a journal article. N=84. No methods section, no statistics, no effect sizes. Secondary analysis of Baumrind's 1967 cohort. **Rossmann's own family was in the study.** She called for replication herself. And the document actually says: *"They should not be made to do the tasks for an allowance."*
- **"The Harvard Grant Study found chores predict success."** **There is no such study.** The Grant Study never measured chores. This traces to a TED talk conflating sources with a 2008 *BMJ* Framingham paper about happiness in social networks. Pure citation laundering.

The best real evidence is *J Dev Behav Pediatr* 2019 (N=9,971, ECLS-K): kindergarten chore frequency predicts third-grade self-competence, **but ORs are 1.17–1.27 and it's correlational.** Chores are a reasonable thing to want. "Science proves it" is not supportable.

### What actually motivates a 7-year-old — and what she can do

**Executive function reality check:**

| Capacity | At age 7 | Design consequence |
|---|---|---|
| Sustained attention on non-preferred tasks | **5–10 minutes** unaided | Any chore needing more must be split |
| Multi-step instructions | No clean "N steps" number exists; verbal WM is the bottleneck | Assume **2–3 steps visible**, revealed sequentially |
| **Time perception** | Friedman: children **cannot use a calendar to relate past and future until ages 7–10**; 6–8-year-olds collapse distances beyond a few months | **A day is comprehensible. A week is the edge. A month is not.** |
| "By 17:00" | Decodable as a clock reading, **not as a duration budget** | **No clock deadlines.** Use routine anchors. |
| Prospective memory | Well below 9–10-year-olds; **external cues help substantially at 6–8** — but cues must be *salient, distinctive, novel, focal* | A subtle badge will be ignored. That's a developmental fact, not a motivation failure. |
| Reading (Norwegian **2. trinn**) | LK20 aims to be reached *by end of Year 2*: "combine letter sounds into words," "read with coherence and comprehension" | Decoding is **effortful and emergent** — and it consumes exactly the working memory the task needs |

**Praise does not work the way you'd assume.** DKR: verbal praise boosted intrinsic motivation for college students (*d*=+0.43) but for **children** it was **+0.11, not significant**. And praise in a *controlling* style actively undermined (−0.44) vs informational praise (+0.66). So: *"Du gjorde alle fire tingene på lista"* beats *"Flink jente!"* — and app-generated praise should never be your motivational engine.

**The best-evidenced mechanic you're not using: implementation intentions.** Breitwieser et al. (*British Journal of Psychology*, 52 effect sizes, 42 studies, N=12,957): **Hedges' g = 0.31**, and — critically — **effects are stronger in younger children** and in children with ADHD, *"suggesting implementation intentions are particularly effective when self-regulation abilities are limited."*

Format matters: contingent **if-then**, child **motivated toward the goal**, plan **rehearsed at least once**.

> Structure chores as *"Når jeg er ferdig med frokost, så setter jeg tallerkenen i oppvaskmaskinen"* — not as a list item. Have her tap through the if-then once during setup. This is cheap, evidence-backed, age-optimal, and almost no chore app does it.

**Streaks:** there is **no** child-specific research. Anyone claiming otherwise is overstating. But the SDT reading is concerning on theory alone: a streak manufactures **introjected regulation** — guilt-driven compliance — the unhealthiest position on the internalisation continuum. And Lally's own data says **missing one opportunity did not materially affect habit formation**, so a streak that breaks on one miss is *behaviourally wrong* as well as harsh. CU Boulder found streak backfire is **attenuated when the streak can be repaired**.

**If you ship streaks: make them repairable, cosmetic, and never attribute the break to the child.** *"I går var en travel dag"* — not *"Du mistet rekka di."* Or ship cumulative progress instead and get the goal-gradient benefit with no cliff.

**Sibling comparison — the one absolute prohibition.** Leaderboards demonstrably harm low performers and are among the three most-cited sources of demotivation in the negative-gamification literature. Independently, **parental differential treatment** is linked to internalizing symptoms, externalizing behaviour, and lasting sibling relationship damage. **A sibling leaderboard is engineered, automated, quantified, permanently-visible PDT.** Note that Ukelønn.no ships exactly this (family streak leaderboard with a podium). Don't copy it.

**The week-4 trough is real but recovers.** Rodrigues et al.: gamification's effect starts decreasing after ~4 weeks, declines for 2–6 weeks, then **shifts to an uptrend between 6 and 10 weeks** — a U-shape (novelty → familiarization). **The correct response to declining engagement at week 5 is not to add mechanics. It's to hold steady.**

---

## 3. Gamification design — auditing what you've built, and what to change

You already have `Levelling.cs`, `RewardScaling.cs`, `Experience.cs`. I ran the numbers on them. Three findings.

### Finding 1: the docstring's pacing is off by 71%, because the curve fights its own decay

`Levelling.cs` claims *"level 20 around four and a half months."* That assumes 60 XP/day. But `RewardScaling.ExperienceFor` reduces XP as level rises, so income falls exactly as costs rise. Simulated at 3 chores/day, 20 base XP, difficulty 2:

| Level | Total XP | Days (docstring assumption) | **Days (with your own decay)** | Slip |
|---:|---:|---:|---:|---:|
| 2 | 100 | 2 | 2 | 1.00× |
| 5 | 800 | 14 | 15 | 1.07× |
| 10 | 2,700 | 45 | **59** | 1.31× |
| 15 | 5,238 | 88 | **136** | 1.55× |
| 20 | 8,282 | 139 | **237** | 1.71× |
| 30 | 15,617 | 261 | **482** | 1.85× |
| 40 | 24,355 | 406 | **>730** | — |

Daily income collapse driving it:

| Level | Levels outgrown | XP multiplier | XP/day |
|---:|---:|---:|---:|
| 1–2 | 0 | 1.000 | 60.0 |
| 5 | 3 | 0.806 | 48.4 |
| 10 | 8 | 0.610 | 36.6 |
| **15+** | 13+ | **0.500 (floor)** | **30.0** |

**The deeper problem this exposes:** in an RPG, low-level monsters pay less *because you go fight dragons*. The content scales with you. **Emily is seven. She cannot level out of difficulty-2 chores by taking on difficulty-8 chores.** There is no dragon. So the treadmill has no exit and decelerates into tedium — precisely the mechanic Habitica's own veterans advise disabling.

### Finding 2: the first level-up step is the worst-placed cost jump in the curve

`Total(L) = 100·(L−1)^1.5` gives deltas of 100, **183**, 237, 280… — an **+83% jump at the very first step**, then +30%, +18%, +14%. For a 7-year-old the second level should feel nearly as fast as the first. Instead it's the steepest relative wall she'll ever hit, on day 2.

### Finding 3: the money model overspends by 7× and decay is the wrong control

Difficulty-2 chore, base 10 kr, 3/day:

| Level | kr/chore | kr/day | **kr/week** | vs. 30 kr Norwegian norm |
|---:|---:|---:|---:|---:|
| 1 | 10 | 30 | **210** | **7.0×** |
| 5 | 7 | 21 | 147 | 4.9× |
| 10 | 5 | 15 | 105 | 3.5× |
| 20 (floored) | 4 | 12 | **84** | **2.8×** |

Decay is being used as inflation control, and it fails at it twice: it **never reaches a sane number** (2.8× after five months), and it's **unbounded in the wrong dimension** — total spend is chores × rate, and chore count has no ceiling. Meanwhile the child experiences five months of pay cuts for getting better at her job. In the real world competence *raises* wages; you'd be teaching the inverse.

### The proposal

#### 3.1 Two currencies, hard-separated

| | **Erfaring (XP)** | **Kroner** |
|---|---|---|
| Earned from | Plikter **and** Oppdrag | **Oppdrag only** + unconditional ukelønn |
| Spendable | **Never** | Yes — cash-out *or* experiences |
| Can decrease | Never | Never (spending is not deduction) |
| Bounded | No | **Yes, by weekly budget** |
| Purpose | Progression, the game | Financial literacy, real value |

#### 3.2 Three item types (Homey's boolean, extended)

- **Plikt** (responsibility) — what a family member does. Bed, own plate, school bag, room. **XP only, 0 kr.**
- **Oppdrag** (job) — genuinely optional, above-and-beyond. Grønseth's test: *"would we have paid someone else to do this?"* Car wash, raking, garage sorting, helgevask. **XP + kroner.**
- **Rutine** (routine) — an ordered if-then sequence anchored to a daily event. Contains plikter. **XP on completion of the whole chain**, which is where the implementation-intention effect lives.

This single taxonomy resolves the Norwegian debate *inside the data model* rather than forcing you to pick a camp, and it matches the de facto consensus: *"et lite grunnbeløp som kommer uansett, og ekstra for oppdrag utover det som forventes som familiemedlem."*

#### 3.3 Invert diminishing returns: levels unlock work, they don't discount it

**Replace `RewardScaling.RewardFor` with an unlock ladder.** Keep price fixed per oppdrag; gate *visibility* by level.

| Tier | Unlocks at | Price band | Example |
|---|---:|---:|---|
| I | Level 1 | 5 kr | Sortere sokker |
| II | Level 5 | 10 kr | Støvsuge stua |
| III | Level 10 | 15 kr | Vaske bilen |
| IV | Level 15 | 25 kr | Helgevask av badet |

Why this is strictly better than reward decay:
- **Preserves the RPG feel you want** — progression visibly changes what's available. Better, actually: unlocks are a *reveal*, and reveals are the strongest single moment in progression design.
- **Removes the pay-cut affect entirely.** Getting better never costs her money.
- **Budget is bounded by construction** — total weekly spend = sum of oppdrag you publish that week. You control it directly; no formula to tune.
- **Solves the no-dragon problem.** You author the ladder to track her actual growing capability. The content scales because *you* scale it.
- **Doubles as the fading mechanism** the token-economy literature says to ship in v1. When a plikt becomes automatic, it *graduates off the board* with a small ceremony — *"å pusse tenner er bare noe du gjør nå"* — which is the win condition, not churn.

**Tradeoff, honestly:** you lose the elegant one-formula pricing model, and you take on the work of authoring the ladder. That authoring is real parent effort (failure mode #3). Mitigate with **OurHome's minutes-as-points default** — pre-fill XP from estimated duration so you only hand-set prices for the handful of oppdrag.

**If you want to keep money decay anyway:** apply it **only to Oppdrag, never to a base allowance**, and frame it as *market rate*, not a pay cut. It's defensible for jobs and indefensible for duties.

#### 3.4 Keep XP decay, but soften it and bound it with Seasons

XP decay is fine — it's unbounded, unspendable, and the RPG convention is legible. But gentle it (`rate 0.05`, `floor 0.6`) and cap outgrowth inside a season.

**Seasons:** a ~12-week arc (aligns with Norwegian school terms). At season end there's a ceremony; **Season Level resets to 1**. What *never* resets: **Kroner, badges, mastered chores, and Lifetime Rank.**

Two tracks, and this is the key structural move:

| | **Season Level** | **Lifetime Rank** |
|---|---|---|
| Range | 1 → ~20 per season | Nybegynner → Hjelper → Lærling → … |
| Resets | Yes, ceremonially | **Never** |
| Purpose | Pace, freshness, the daily bar | Permanence, identity, the Finch ratchet |

This one mechanic fixes four documented failure modes at once: the deceleration treadmill, the week-4 novelty cliff (a 12-week arc has a visible end), the return-cost problem (a new season is a clean slate — the strongest retention lever in the research, cf. Nipto), and it gives you a natural quarterly checkpoint to graduate chores and re-tune.

Framing matters enormously: **a season ends in a trophy, not a wipe.** *"Sesong 1 fullført! Du nådde nivå 19."*

#### 3.5 Proposed season curve

`Total(L) = 40(L−1) + 8(L−1)²`

| Level | Total XP | Δ | Δ growth |
|---:|---:|---:|---:|
| 2 | 48 | 48 | — |
| 3 | 112 | 64 | +33% |
| 4 | 192 | 80 | +25% |
| 5 | 288 | 96 | +20% |
| 8 | 672 | 144 | +12% |
| 10 | 1,008 | 176 | +10% |
| 15 | 2,128 | 256 | +7% |
| 20 | 3,648 | 336 | +5% |

Marginal cost is **Δ(L) = 16L − 8** — each level costs exactly 16 XP more than the last. Linear, predictable, tunable with one constant. Compare the first step: **+33% vs. your current +83%.**

**Season pacing** (12 weeks = 84 days, decay rate 0.05, floor 0.6):

| Chores/day @20 XP | L2 | L5 | L10 | L15 | **Season-end level** |
|---|---:|---:|---:|---:|---:|
| 2 | day 2 | day 8 | day 31 | day 73 | **16** |
| **3** | **day 1** | **day 5** | **day 21** | **day 49** | **19** |
| 4 | day 1 | day 4 | day 15 | day 36 | 22 |

Level 2 on the **first evening** — the first day's work visibly counts. A level roughly weekly through the middle of the season. Ends near 20 regardless of effort level, so the season completes for a lax week as well as a diligent one.

Tuning knobs: `A=40` sets early pace, `B=8` sets deceleration, season length sets the ceiling. Three constants, orthogonal effects.

#### 3.6 Fairness when child #2 arrives

- **Each child's season and level are their own.** No shared scale, no cross-child totals, no ranking. Non-negotiable per the PDT evidence.
- **Difficulty is authored per-child.** "Difficulty 3" means *for this child* — a 4-year-old's difficulty-3 and a 9-year-old's differ. Store difficulty on the **Assignment**, not the **ChoreDefinition**.
- **Cooperative goals only.** If you want a shared family target, make it one bar everyone fills together and everyone reaches together. Serves relatedness instead of attacking it. (S'moresUp's *Collaborate* type; never its *Compete* type.)
- Ukelønn scales by age independently of the game.

#### 3.7 Mechanics: ship / consider / never

**Ship in v1:** XP + Season Levels · Lifetime Rank · if-then routine chains · unlock ladder · collection/badges (cumulative, never lost) · confetti + sound on completion · avatar customisation bought with a *cosmetic-only* currency (Sweepy's separate sink — keeps cosmetics from competing with real money).

**Consider later:** repairable cosmetic streaks (with grace days) · seasonal quests ("gjør 5 oppdrag denne sesongen") · a pet that grows monotonically (Finch's model — reward-receiver decoupling is genuinely powerful) · co-op family goals.

**Never:** quality scores · point deduction · sibling leaderboards · anything that can decrease · HP/damage (Habitica's inverted punishment: hard tasks damage more, *"but if I fall off the wagon so hard I don't even do the easy stuff, that's when I need the bigger kick"*) · in-app negotiation/bidding surfaces.

---

## 4. Feature roadmap

**The strategic point first.** The research says chore gamification burns out in 2–12 weeks, but the **calendar / mental-load function is what families still use years later**. Skylight's own users: *"Initially it had the cool new tech factor, then chores and stars which worked for a while. Now… it's mostly just a digital picture frame."* Its actual killer feature isn't chores — it's **Magic Import** (photograph a flyer → event appears), because *manual entry is the real failure point*.

> **If you build only the chore game, you're building the part that dies.** Build the chore board as Emily's engaging surface, but get the household-utility spine in early so the app stays alive for the adults after the novelty passes.

### MVP — "Emily has a reason to open it every day, and it costs you under 2 min/day"

The bar: *the parent-side daily effort must be lower than the nagging it replaces.* Failure mode #3 kills more of these apps than anything except the return cost.

1. Household, Members, roles (**done**), PIN for parents / tap-to-select for children
2. ChoreDefinitions → schedules → **Occurrences** (get recurrence right; it's broken in shipping commercial products)
3. **Plikt / Oppdrag / Rutine** taxonomy
4. **If-then routine chains** anchored to daily events, not clock times
5. Child board: **today only**, icon-first, **TTS on every card**, one task at a time, swipe-to-complete
6. XP, Season Levels, Lifetime Rank, level-up celebration
7. Completion → **Verification** (with auto-verify per chore so trivia doesn't queue)
8. Kroner ledger + unconditional weekly ukelønn + oppdrag earnings
9. **Payout queue + weekly payday** (§6)
10. Reward catalogue: cash-out **and** non-monetary (skjermtid, filmkveld, velge middag) — Kroni's first-class experiences
11. Wall-tablet kiosk mode + fast user switch
12. Parent notification on completion, **actionable from the notification** (ChoreOps' pattern — approve without opening the app)

**Explicitly not in MVP:** streaks, pets, avatars-beyond-a-picture, photo proof, quests, multi-child. Ship the loop, let it run 6 weeks past the novelty trough, then decide.

### Phase 2 — "the adults keep it alive"

Shared **calendar** (the retention spine — iCal subscribe from Google/Apple so it fills itself; manual entry is the documented failure point) · shared **lists** (grocery, shopping) with real-time sync that *actually works* — Cozi's sync being broken is its top complaint · **meal planning** → auto-generated grocery list (or integrate Mealie/Tandoor rather than rebuilding) · **badges/collections** · **cosmetic avatar economy** · **savings goals** (sparemål with a visible bar) · second child + Rotate/Collaborate chore types · house maintenance schedule on a **Tody-style decay model** with *"Just Did It"*, **Pause**, and a global Relaxed/Standard/Proactive dial · **"Hvem er hjemme?"** presence.

### Phase 3 — "family life OS"

Homework/school (Norwegian school portal integration if feasible) · screen-time as a *purchasable reward* rather than a policed limit · packing lists (templates for gym/swim/trips) · pantry/inventory (Grocy-style — but note *"if I were disciplined enough to keep up with that, I probably wouldn't need an app like Grocy"*) · pets & medication schedules · document vault (forsikring, garantier, passnummer) · budgets & recurring bills · wishlists (birthday/Christmas, shared with grandparents) · seasonal quests · Home Assistant integration (NFC tags at the chore location — Chorecast's idea; genuinely compelling for a 7-year-old) · voice.

### Someday / probably never

Travel planning · guest & visit tracking · subscription tracking · photos (use Immich) · notes (use Obsidian) · anything a good dedicated self-hosted app already does.

**Roadmap principle:** every phase must survive the parent-effort test. When a feature's steady-state cost exceeds its steady-state benefit, cut it. The graveyard is full of feature-maximalist family apps — S'moresUp: *"Too complicated and confusing!"*, 10 minutes to add one chore.

---

## 5. UX — two products in one app

### The child's surface

| Principle | Concretely | Source |
|---|---|---|
| **Icon-first, text-second** | Every chore identifiable from its image alone. Text is a label for you, a bonus for her. | 2. trinn decoding is effortful and eats the WM the task needs |
| **TTS on every card, default-on** | Tap-to-hear. Removes the decoding tax entirely. | NN/g: visual + audio together works best; OpenChore ships this for ≤7 |
| **No clock times** | "Etter frokost", "Før middag", "Før leggetid" | Friedman on time cognition + Keller et al. on routine-vs-time cues — *both* point the same way |
| **Today only** | The week view is a *parent* view | A week is at the edge of comprehension; a month is not comprehensible |
| **One task at a time** | Multi-step chores decomposed into 2–3 sub-steps, revealed sequentially | No reliable "N steps" number exists; design defensively |
| **Exaggerated feedback** | Confetti, sound, a big satisfying state change. Not a subtle checkmark. | NN/g: children need exaggerated, not subtle, cues |
| **Salient cues** | The reminder must be distinctive and central. A badge will be ignored — that's developmental, not motivational. | Prospective memory literature is specific on cue characteristics |
| **Touch targets ≥ 64px**, generous spacing, swipe-to-complete | | |
| **Never a wall of text.** Never a modal she can't dismiss. Never a form. | | |

**Language audit — do this once, mechanically.** No *må*, *skal*, *husk å*, *ikke glem*. Use *du kan*, *når du er klar*, *neste*. Controlling praise actively undermined (*d*=−0.44) where informational praise helped (+0.66). And ship a **rationale line** on every chore — *"Så vi kan spise sammen ved bordet"* — because rationale provision is one of the few autonomy-support components that's trivially implementable in software.

**Add a "this one's boring" tap** that the app accepts without argument and you can see. Acknowledging negative affect is autonomy-supportive; suppressing it is controlling. Costs you a button.

### The parent's surface

Dense, fast, keyboard-friendly, week-at-a-glance. Bulk edit. The critical constraint: **approval must be possible without opening the app** — actionable push notification with an Approve button.

### Auth — one pushback on your current design

`Pin.cs` says four digits "because the primary user is seven years old and signs in on a wall tablet several times a day."

**A 4-digit PIN typed several times a day is a real barrier at seven**, and right now it defends against a threat that doesn't exist — there is no sibling. Note that **HomeHub (1.2k★, the strongest adoption signal of any self-hosted family app) is deliberately no-login**: *"trusted home network, zero auth friction for non-technical family."* OpenChore does the same — kids authenticate by header session, PIN-gated admin panel only.

**Recommendation:** avatar tap for children (no PIN), PIN for parents. Add child PINs when a second child exists *and* actually causes a problem. Your `IMemberSession` design already accommodates this — it's a policy change, not an architecture change.

**And fix fast-switching before you need it.** Homey requires a **full app relaunch** to switch children; Habitica has no account switcher at all — *"logging in and out is not only cumbersome, but impossible at their age"* for a 6-year-old. Shared-device UX is broken in *every* product surveyed. One tap to switch, always visible.

### Kiosk mode

Wall tablet, always-on, auto-rotating ambient view. Skylight's documented flaw: **tasks live on a separate tab from the home screen**, so parents fake chores as all-day calendar events to make them visible. **The chore board must be the ambient default**, not a tab.

### Offline

It's a home LAN app — network partitions are rare but the tablet will sleep. Optimistic local completion with sync-on-reconnect. Never lose a tap. Never show a spinner to a 7-year-old.

### Daily loops

**Emily (07:15, before school):** tablet shows her face and *"God morgen, Emily"* → today's morning routine chain, one card: *"Når jeg har spist frokost, så setter jeg tallerkenen i oppvaskmaskinen"* → tap → sound + confetti → next card → chain completes → XP bar moves visibly → done in under 90 seconds. **Afternoon (16:00):** same, 2–3 cards. **Evening:** if a level-up happened, the celebration waits for her rather than firing to an empty room.

**Parent (non-admin):** push notification: *"Emily fullførte 'Rydde rommet'"* with an Approve button. Tap. Done. Never opens the app on a normal day. **Saturday:** payday notification, one confirm.

**Parent-admin (you):** same daily loop, plus ~10 minutes on Sunday reviewing the week, adjusting the coming week's oppdrag, and — quarterly — the season ceremony: graduate mastered chores, publish the next tier of the unlock ladder, bump ukelønn for inflation.

**Target: the non-admin parent's total weekly effort is under 5 minutes.** If it isn't, the app dies at week 6 like all the others.

---

## 6. The reward-payout workflow

Design constraints, from the evidence:
- **XP credits instantly** — immediate token delivery is what makes token economies work.
- **Money settles weekly** — batching is what prevents parent burnout (failure mode #3).
- **Nothing is ever deducted.** Rejection returns work to the board; it never removes earnings.

### States

```
Occurrence
  └─ Scheduled ──▶ Available ──▶ Claimed ──▶ Verified ──▶ Earned
                       │            │            │
                       │            │            └─▶ Returned ──▶ Available
                       │            └─▶ (auto-verify) ──▶ Earned
                       └─▶ Skipped (no penalty, logged, rolls forward)

Earning ──▶ Wallet (kroner) + XP ledger (immediate, immutable)

PayoutRequest
  └─ Pending ──▶ Batched ──▶ Confirmed ──▶ Settled
                    │
                    └─▶ Held (parent defers; funds stay in Wallet, never lost)
```

**`Returned`, not `Rejected`.** Copy: *"Ikke helt ferdig ennå"* — the item goes back to the board. **No deduction. No negative event. Ever.** Iwata & Bailey is why: the reward version of a token system increases adult approval behaviour; the cost version changes nothing.

**Auto-verify is a per-ChoreDefinition flag** and should default **on** for anything trivially checkable in passing. Manual verification on 15 items/day is how you burn out by week 3. Reserve it for oppdrag (where money moves) and genuinely checkable plikter.

### Weekly payday

**Lørdag morgen. One screen. One button.**

```
UTBETALING — lørdag 14. mars

Emily                                          
  Ukelønn (fast)                        30 kr
  Oppdrag: Vaske bilen                  15 kr
  Oppdrag: Sortere sokker                5 kr
                                       ──────
  Å betale ut                           50 kr
  Spares automatisk (20%)              −10 kr  → Sparemål: LEGO-sett (140/300 kr)
                                       ══════
  Vipps til Emily                       40 kr

               [ Send med Vipps ]   [ Betal kontant ]   [ Vent til neste uke ]
```

**Settlement is manual confirmation, not automation.** There is no legal API path for a private individual (Vipps ePayment needs an organisasjonsnummer; PSD2 needs Finanstilsynet konsesjon). You tap "Send med Vipps", the app opens Vipps with the amount pre-filled, you send, you confirm in the app. The app records `Settled` with method and timestamp. **This is exactly the design Ukelønn.no and Kroni use, and it's what keeps you outside Finanstilsynet's perimeter.**

Verified fact worth knowing: **Vipps genuinely works for a 7-year-old.** No BankID needed; you add her from your own Vipps, the other parent approves by SMS, and — critically — *"selv om denne funksjonen er skrudd av, kan barnet fortsatt motta penger."* Receiving works with sending disabled. That's exactly the shape you want.

Cash is a legitimate alternative at seven — Norwegian consumer economists stress physical money at this age, and a sparegris she can hold beats a number on a screen.

### Splits and banked savings

Steal FamZoo's **splits**: named percentage allocations totalling 100%, applied to both ukelønn and oppdrag. For a 7-year-old, keep it to two: **Bruke / Spare**. Add **Gi** later if it means something to her.

**Savings goals** are the strongest financial-literacy mechanic here — Mandell's finding is that allowances only matter when they generate *conversations about money*. A visible bar toward a named object does that. Show it in kroner *and* in weeks-to-go — but note she can't reason about "6 weeks" as a duration, so render it as a bar with a picture, and say *"omtrent like lenge til som fra jul til nå"* if you want a time anchor.

**Parent-paid interest** (FamZoo/Greenlight — average parent sets 18%) is a lovely teaching device and trivially cheap on a virtual ledger. Phase 2.

### Disputes

A 7-year-old *will* mark things done that aren't. This is developmentally normal — the majority of elementary-age children cheat in experimental paradigms, and cheating decreases with age and inhibitory control. It's not a character problem.

- **Frame verification as noticing, not auditing.** *"Pappa så at du gjorde det"* — not *"Godkjent"*.
- Returning an item is **never punitive** — no deduction, no strike, no record she sees.
- If a specific chore is repeatedly returned, that's a **signal the chore is mis-specified** (too hard, unclear "done" condition, wrong anchor), not that she's dishonest. Surface it to the parent as a suggestion to split or redefine.
- **Photo proof: don't ship it in v1.** It reads as surveillance, S'moresUp's stayed broken for four months, and it adds parent review load — the exact thing you're minimising.

### Ledger

Append-only, per-member, every entry carrying `reason` and `source`. Two views: **hers** (big numbers, few rows, pictures — "denne uka") and **yours** (full history, filterable, exportable). Since this is event-sourced, the ledger is a projection, not a table — and RoosterMoney's nicest touch is worth copying: **every ad-hoc Boost carries a note explaining why**, which converts a bonus from a controlling reward into informational feedback.

---

## 7. Domain glossary — proposed ubiquitous language

Norwegian domain terms where they carry meaning the English loses (*plikt*, *oppdrag*, *ukelønn*), English elsewhere. This is the vocabulary to event-model against.

### Household & identity

| Term | Definition | Lifecycle |
|---|---|---|
| **Household** | The single family and boundary of all data. One per deployment. | Created → Active (never deleted) |
| **Member** | A person in the Household. | Invited → Active → Suspended → Departed |
| **MemberRole** | Child / Parent / Administrator. *Authority, not age* — already correct in your code. | Assigned → Promoted → Demoted (exactly one Administrator invariant) |
| **Credential** | PIN hash or tap-to-select token. Never the PIN itself in the event stream. | Set → Rotated → Revoked |
| **MemberSession** | Who is acting on the current request. Server-side authority. | — |

### Work

| Term | Definition | Lifecycle |
|---|---|---|
| **ChoreDefinition** | The *template*: name, icon, rationale, kind, difficulty band, estimated duration, verification policy, TTS text. Never scheduled itself. | Drafted → Published → Retired / **Graduated** |
| **ChoreKind** | `Plikt` \| `Oppdrag` \| `Rutine`. **The most important enum in the model** — decides whether money can attach. | Immutable after publish |
| **Routine** | An ordered chain of ChoreDefinitions bound to an **Anchor**, expressed as if-then. The implementation-intention carrier. | Drafted → Published → Retired |
| **Anchor** | A named daily event: `EtterFrokost`, `EtterSkolen`, `FørMiddag`, `FørLeggetid`. **Replaces clock times entirely.** | Defined per Household |
| **Schedule** | How Occurrences are generated. Either **fixed** (bins go out Tuesday) or **completion-based** (change the filter 90 days after last done). *Per-chore choice* — Donetick's insight, and the right answer. | Attached → Paused → Resumed → Detached |
| **Assignment** | Binds a ChoreDefinition to a Member, carrying **per-child difficulty**. Modes: `Fixed`, `Rotating`, `OpenToAnyone`, `Collaborative`. **Never `Competitive`.** | Created → Active → Reassigned → Ended |
| **Occurrence** | One instance of a chore, on one day, for one Member. **The thing Emily actually taps.** | Scheduled → Available → Claimed → Verified → **Earned** · or → Returned → Available · or → Skipped |
| **Completion** | The claim that an Occurrence was done. Records who, when, from which device. | Claimed (immutable) |
| **Verification** | A Parent's confirmation, or auto-verification by policy. | Pending → Verified \| Returned |

### Progression

| Term | Definition | Lifecycle |
|---|---|---|
| **ExperiencePoints** | Non-negative, non-spendable, never decreasing. *(Already correctly constrained in your validator — treat that as an invariant, not an accident.)* | Awarded (append-only) |
| **Season** | A ~12-week progression arc. | Opened → Active → **Completed** (ceremony) → Archived |
| **SeasonLevel** | Level within the current Season, 1→~20. Resets at season end; **framed as graduation, never as loss.** | Derived from season XP |
| **LifetimeRank** | Never-resetting title track from cumulative lifetime XP. The monotonic ratchet. | Derived; **can only increase** |
| **Difficulty** | 1–10, **relative to this child**. Move it from ChoreDefinition to **Assignment**. | Set → Adjusted |
| **UnlockTier** | Level threshold gating visibility of an Oppdrag band. Replaces reward decay. | Defined → Reached (irreversible) |
| **Mastery / Graduation** | A ChoreDefinition that has become automatic and *leaves the board* with a ceremony. **The win condition**, and your fading mechanism. | Tracked → Graduated |
| **Badge** | A permanent, cumulative award. **Never revocable.** | Earned (terminal) |
| **Quest** | A time-bound seasonal challenge. Expiring is silent — no failure state. | Offered → Accepted → Completed \| Expired |

### Money

| Term | Definition | Lifecycle |
|---|---|---|
| **Wallet** | A Member's kroner balance. A projection of the Ledger, never authoritative itself. | — |
| **LedgerEntry** | Append-only, signed amount, always carrying `reason` + `source`. **Negative entries only ever represent *spending*, never punishment.** | Appended (immutable) |
| **Ukelønn** | The unconditional weekly allowance. Task-noncontingent by design (*d*=−0.14, n.s. — harmless). | Configured → Accrued weekly → Included in Payout |
| **Earning** | Kroner from a verified **Oppdrag**. *Plikter can never produce one — enforce at the type level.* | Created on Verification |
| **Split** | Named percentage allocation (Bruke/Spare) totalling 100%. Applied at settlement. | Configured → Applied |
| **SavingsGoal** | A named target with an amount and a picture. | Created → Funded → **Reached** → Spent |
| **PayoutRequest** | The parent's action queue item. | Pending → Batched → Confirmed → **Settled** · or → Held |
| **Payout** | A batched weekly settlement across all Members. | Drafted → Confirmed → Settled (method: Vipps \| Kontant \| Bank) |
| **Settlement** | The manual confirmation that real money changed hands. **Never automated — no legal API path exists.** | Recorded (immutable) |
| **Reward** | A catalogue item purchasable with kroner: cash-out **or** experience (skjermtid, filmkveld, velge middag). | Listed → Claimed → Granted |
| **Boost** | An ad-hoc parent bonus. **Must carry a note explaining why** (RoosterMoney) — converts a controlling reward into informational feedback. | Granted (immutable) |

### Concepts that must never exist

Worth writing down as an ADR, because each will feel like a good idea at some point:

- **`Quality` / `Rating` / `Stars` on a Completion** — the *d* = −0.88 mechanic.
- **`Penalty` / `Deduction` / negative XP** — no efficacy gain, suppresses the adult behaviour that makes rewards work.
- **`Leaderboard` / `Ranking` / any cross-member comparison** — automated parental differential treatment.
- **`SpontaneousHelp` as an earnable** — the one behaviour with genuine intrinsic motivation to destroy.
- **`Punishment`** — the app *reports*; the parent applies logical consequences in person.

---

## 8. Honest risks

1. **You will build a beautiful system Emily uses for six weeks.** That's the modal outcome across every product surveyed, including ones with far more resources. Expect the week-4 trough, know it recovers at 6–10 weeks, and **don't respond by adding mechanics.**
2. **The evidence for home token economies run by parents over months is essentially absent.** Classroom, few weeks, researcher-supervised — that evidence is decent. Yours is a genuine gap in the literature. Design so partial collapse is survivable.
3. **The parent-effort budget is the real constraint**, not the feature set. Measure it. If your Sunday review creeps past 15 minutes, cut features.
4. **Money is the riskiest part of your stated design.** The safest structure — unconditional ukelønn decoupled from the board, plus paid oppdrag only for genuine above-and-beyond work — is *also* what Lieber, Rossmann, Sandmæl and Kvadsheim independently arrived at, *and* what the majority of Norwegian families already do. That convergence is worth taking seriously.
5. **Punishment mechanics have no upside available to you.** Equal short-term compliance, worse internalisation, and they remove the mechanism that makes reward systems work. I'd cut them entirely and rely on logical consequences delivered in person.

**The success condition is that the app becomes unnecessary for any given chore.** Build graduation in from day one and treat it as the win, not as churn.

---

### Sources

Prior art: [Trustpilot – Greenlight](https://www.trustpilot.com/review/greenlight.com) · [BBB – Greenlight](https://www.bbb.org/us/ga/atlanta/profile/financial-services/greenlight-financial-technology-inc-0443-27762270/complaints) · [ChoreOps](https://github.com/ccpk1/ChoreOps) · [Donetick](https://github.com/donetick/donetick) · [OpenChore](https://github.com/liftedkilt/openchore) · [HomeHub](https://github.com/surajverma/homehub) · [Awesome self-hosting for families](https://github.com/relink2013/Awesome-Self-hosting-for-the-whole-family) · [Ukelønn (App Store)](https://apps.apple.com/no/app/ukel%C3%B8nn/id6444419148) · [kode24 – Ukelønn interview](https://www.kode24.no/artikkel/ronny-lagde-ukelonn-app-i-net-maui-na-haper-han-a-tjene-penger-pa-den/202129) · [Vipps under 15](https://vipps.no/under-15)

Evidence base: [Deci, Koestner & Ryan (2001) full results](https://www.selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf) · [Cerasoli, Nicklin & Ford (2014)](https://selfdeterminationtheory.org/wp-content/uploads/2017/06/2014_Cerasoli_Intrinsic.pdf) · [Warneken & Tomasello (2008)](https://pubmed.ncbi.nlm.nih.gov/18999339/) · [Joussemet, Landry & Koestner (2008)](https://selfdeterminationtheory.org/SDT/documents/2008_JoussemetLandryKoestner_CanPsych.pdf) · [Mageau et al. (2018) logical consequences](https://selfdeterminationtheory.org/wp-content/uploads/2018/03/2018_MageauLesssardEtal.pdf) · [Token economy meta-analysis (2016)](https://eric.ed.gov/?id=EJ1141302) · [Jowett Hirst et al. (2016) JABA](https://onlinelibrary.wiley.com/doi/10.1002/jaba.294) · [Iwata & Bailey (1974)](https://pubmed.ncbi.nlm.nih.gov/4443323/) · [Rossmann primary document](https://ghk.h-cdn.co/assets/cm/15/12/55071e0298a05_-_Involving-children-in-household-tasks-U-of-M.pdf) · [Harvard chores claim debunk](https://raisinghealthyfamilies.com/harvard-study-hoax/) · [Chores & self-competency, N≈10,000](https://pubmed.ncbi.nlm.nih.gov/30507727/) · [Breitwieser et al. – implementation intentions in children](https://bpspsychub.onlinelibrary.wiley.com/doi/10.1111/bjop.70065) · [Lally et al. (2010)](https://onlinelibrary.wiley.com/doi/10.1002/ejsp.674) · [Keller et al. (2021) routine vs time cues](https://bpspsychub.onlinelibrary.wiley.com/doi/10.1111/bjhp.12504) · [Friedman – children's time knowledge](https://pubmed.ncbi.nlm.nih.gov/11016556/) · [Udir LK20, 2. trinn](https://www.udir.no/lk20/nor01-06/kompetansemaal-og-vurdering/kv116?lang=eng) · [NN/g – UX for children](https://www.nngroup.com/reports/children-on-the-web/) · [Negative effects of gamification](https://arxiv.org/pdf/2305.08346) · [Novelty vs familiarization effect](https://educationaltechnologyjournal.springeropen.com/articles/10.1186/s41239-021-00314-6) · [CU Boulder – broken streaks](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions) · [PDT and sibling outcomes](https://pmc.ncbi.nlm.nih.gov/articles/PMC6329658/) · [AAP age-appropriate chores](https://www.healthychildren.org/English/family-life/family-dynamics/communication-discipline/Pages/Chores-and-Responsibility.aspx)
