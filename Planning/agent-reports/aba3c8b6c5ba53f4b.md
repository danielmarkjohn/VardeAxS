# Agent report `aba3c8b6c5ba53f4b`

> Extracted from the subagent transcript at checkpoint time.
> **Task opened with:** You are doing WEB-ONLY product research (no codebase work, NO file writing whatsoever — return everything as your final assistant message text). Use WebSearch and WebFetch extensively. Prioritize REAL…

---

I hit two hard constraints worth stating up front: **reddit.com blocks Anthropic's crawler entirely** (both WebSearch domain filtering and WebFetch), so Reddit evidence below is thread titles + search-index snippets obtained via DuckDuckGo's HTML endpoint, not full thread reads. And **the entire "chore app" search space is polluted by AI-generated SEO farms run by competitor apps** (choresplit.com, familytasks.org, tidied.app, tidywell-app.com, getsense.ai, kikaroo.app, growtide.app, twiggly.app, kunba.app, getourplace.app, pointwisesystem.com) — I ignored all of them as evidence. My primary sources are the **iTunes customer-review RSS feed** (`itunes.apple.com/us/rss/customerreviews/...`), which returns raw 1-5 star reviews with dates, and the **iTunes lookup API** for authoritative version/update dates.

---

# 1. OurHome (ourhomeapp.com) — CONFIRMED DEAD

**1. What it does:** Free family chore + points + rewards app with a shared grocery list, calendar, and messaging. Cape Horizon Pty. Ltd.

**2. Gamification model:** Points-per-chore, where the default point value was **the task's duration in minutes** — a 15-minute chore = 15 points ([couponpac review](https://www.couponpac.com/top-10/household-chore-apps/ourhome/), [noobie review](https://noobie.com/ourhome-app-review/)). This is the single most elegant mechanic I found in this whole research: it makes point values self-calibrating and non-arbitrary, and it removes the parent's burden of "what is emptying the dishwasher worth?" Parents defined rewards priced in points. Per-member activity logs and progress tracking. No levels, no avatars, no streaks — deliberately plain.

**3. Reward/payout:** Virtual points only, redeemed against parent-defined rewards (allowance, a movie trip). No banking rails, no cash-out, no gift cards.

**4. What users praised:** The task system and the predictive grocery list. r/selfhosted called it "most recommended app for tracking kids' chores, allowances, rewards, and such" ([thread](https://reddit.com/r/selfhosted/comments/v157gt/allowancebanking_management_for_kids/)). A 2015 Reddit quote resurfaced in later coverage: "My family has been using it for about 2 months now and it's been working well. The whole task system is the best bit."

**5. What users complain about:** It stopped existing. Hard evidence:
- The iOS app (ID 879717020) **returns nothing from the iTunes lookup API** and `apps.apple.com/us/app/ourhome-chores-and-rewards/id879717020` returns **HTTP 404**. It is delisted.
- Android last updated **October 24, 2020**, v3.14.4, with a rating that decayed to **3.2 stars across 4,360 ratings** ([appheros mirror of the Play listing](https://ourhome-chores-rewards-groceries-and-calendar.appheros.com/en/us/android/com.getfairshare.ourhome/app/)) — note the contrast with peers at 4.6-4.8.
- [AlternativeTo](https://alternativeto.net/software/ourhome/about/) flags it **discontinued**: "The mobile apps are unavailable, and the website is not secure anymore." Last App Store update recorded as October 26, 2020.
- ourhomeapp.com now **refuses connections** (ECONNRESET on direct fetch). Last Wayback snapshot: 2025-09-09.
- User reports converge on **September 2023** as the lockout date, with no announcement and no support replies.

**6. Pricing / business model:** Completely free, ad-free, no IAP. **This is why it died.** There was no revenue to fund a backend that thousands of families depended on for sync.

**7. Design lesson to steal:** Steal the **minutes-as-points** default. Avoid the business model — a free app with a mandatory server is a time bomb; the data lives on someone else's dime until it doesn't.

---

# 2. S'moresUp (smoresup.com) — ALIVE, BUT BEING QUIETLY SUCCEEDED

**Status verdict: alive, actively sold, but the iOS app has not shipped since October 23, 2025 (~9.5 months stale) while the same developer ships a different app monthly.**

**1. What it does:** Heavyweight family OS — chores, allowance wallet, calendar, and a family social feed. Rotation 5, LLC.

**2. Gamification model:** In-app currency called **"S'mores"** earned by completing chores and healthy habits, banked in a **Wallet**, redeemable for parent-defined rewards or savings goals. The genuinely interesting mechanic is the **chore-type taxonomy** gated behind Premium: **Rotate** (chore cycles between members automatically), **Compete** (members race for the same chore), and **Collaborate** (members must jointly complete it) — plus **photo proof** and approval workflows ([pricing page](https://www.smoresup.com/pricing)). Families can opt out of rewards entirely and route completion to an activity or a charity donation instead ([Common Sense Media](https://www.commonsensemedia.org/app-reviews/smoresup-best-chores-app)). A **"Family Campfire"** social feed carries photos and updates. Marketing claims a "ChoreAI" scheduler and a Bosch Home Connect integration that generates tasks from smart appliances.

**3. Reward/payout:** Virtual S'mores → parent-approved redemption. No banking rails, no real-money transfer.

**4. What users praise:** Breadth and customization. App Store: "we are thoroughly overwhelmed by the amount of information this will track while also giving so much flexibility to customize it." Landing page testimonials cite the Compete/Collaborate types: "My kids are loving the competition and even collaborating on chores."

**5. What users complain about (verbatim, from the iTunes review feed):**
- **Support is a black hole.** "The customer service is non-existent. I have submitted two tickets with follow-up and I don't even get an acknowledgment." / "No support" (Jan 21, 2024): ~10 support questions over 23 days, zero replies. / "Terrible Customer Service" (Feb 11, 2024): "The app stopped working for us a few days after paying for the upper level and the developers DO NOT RESPOND!" / "Love the app when it works!" (Feb 6, 2024): locked out three days, no response despite a fresh annual subscription.
- **Features silently rotting.** "Use to be the best" (Oct 16, 2025, 1★): "The feature a photo proof no longer works" — support contacted four months earlier, unresolved. "Missing Photos" (Mar 4, 2025, 2★): kids' completion photos stopped appearing, so working parents can't approve.
- **Performance.** "The load/refresh rate is terribly slow. I nearly always have to kill the app on my phone before I open it again." / "App Crashes" (Sep 14, 2025): crashes for the whole family, three support contacts, one reply. / "Great concept" (Sep 10, 2025): freezes, requires manual refresh after chore completion, **unwanted notifications with no disable option**, and re-shows the tutorial on every launch.
- **Setup overhead is the recurring theme.** "Very confusing!" (Mar 6, 2025): "Too complicated and confusing!" — 10 minutes to add one chore. "Adding chores": "Why is that when I go to add a chore there are soooooo many categories that it glitches around." "Great concept, too hard to use." "Frustrating setup": mandatory tour, mandatory first family message, no skip.
- **Kids losing interest + cross-platform sync failure**, in one review ("Has potential", Jul 16, 2021): child lost interest quickly, **multiple notifications for the same task**, and **Android↔Apple sync issues with rewards**.
- **Data loss / lockouts.** "Terrible execution" (Feb 22, 2025): "app frequently locks out children, loses data, and malfunctions… switched to text messages instead."
- **Billing.** "Won't stop charging even after canceled" (Jan 19, 2024).

**6. Pricing / business model — this is the standout finding.** S'moresUp has run the same "lock in before the deadline" price-hike playbook two years running:
- Introductory **$4.99/mo** at launch (~2020)
- → **$7.99/mo / $79.99/yr** effective **July 5, 2025**
- → **$9.99/mo / $99.99/yr** effective **July 5, 2026**, with "subscribe before July 4, 2026 and keep $7.99/mo for as long as you are subscribed" ([pricing page](https://www.smoresup.com/pricing))

That's a **100% list-price increase in 12 months**. (Caveat: the 2025 figures come from a search-engine snapshot of the same page; the 2026 figures come from my direct fetch. Current App Store IAPs still read $7.99 / $79.99.) Meanwhile the same page cross-sells **"It's a Family Thing!" (IAFT)** at $99.99/yr as the "next-generation" app.

**The succession signal:** iTunes lookup shows **S'moresUp last updated 2025-10-23** (895 ratings, 4.21★, live since Dec 2017), while **It's a Family Thing! last updated 2026-07-03** (5 ratings, 4.40★, live since Feb 2024) — same seller, Rotation 5, LLC. Engineering attention has moved to the new SKU while the old one's price goes up. This is the pre-death pattern, not the death itself.

**7. Design lesson:** **Steal Rotate/Compete/Collaborate** — three chore *relationship types* is a far richer primitive than "assign to person," and it's the only mechanic in this cohort that models multi-person dynamics rather than individual scorekeeping. **Avoid** the feature-maximalist onboarding: when a 1★ review says it took 10 minutes to create one chore, your Premium taxonomy has become a tax.

---

# 3. Homey (homeyapp.net) — ALIVE ON PAPER, BROKEN AT THE FRONT DOOR

## The name collision, explicitly

There are two completely unrelated products called Homey, and it is genuinely bad:

| | **Homey** (this one) | **Homey** (the other one) |
|---|---|---|
| Domain | **homeyapp.net** | **homey.app** |
| Company | HomeyLabs Inc | Athom B.V. (Netherlands) |
| Product | Kids' chores + allowance + bank transfers | Smart-home automation hub (hardware) |
| Origin | iOS since Dec 22, 2015 | Kickstarter, May 2014 |

Athom's Homey has a Wikipedia article ([Homey (smart hub)](https://en.wikipedia.org/wiki/Homey_(smart_hub))), a hardware line (Homey Pro), an app store, and a large community forum ([community.homey.app](https://community.homey.app/)). Searching "Homey app" returns the smart hub almost exclusively; the chore app is buried. The chore app is effectively **un-findable by name** — it can only be reached via "Homey chores allowance." For a consumer app whose entire growth channel is parents searching an app store, losing your own name to a hardware company with 100x the search volume is close to fatal. Note also that Wikipedia carries a [disambiguation page for "Homey"](https://en.wikipedia.org/wiki/Homey) — the collision is documented, not theoretical.

**1. What it does:** Chores → allowance → real money in a kid's bank account, framed as financial literacy. HomeyLabs Inc.

**2. Gamification model:** The core mechanic is **a moral distinction, not a game**: parents explicitly classify each item as a **responsibility** (unpaid — expected of a family member) or a **job** (paid — earns money). That framing is the most thoughtful thing in the category, because it directly addresses the "you're paying your kid to be a person" critique of chore-money apps. Around it: recurring chores with due times and photo attachments, **savings "jars"** with visual goal progress, **IOU tracking** for owed allowance, family chat, and — as of the January 2026 release — **"Homey Heroes," a squad of animated companion characters** added purely as a motivation layer. Kids can also *request* chores of their parents (e.g. "the lightbulb in my bathroom needs changing"), which inverts the usual one-way assignment flow.

**3. Reward/payout — the most "real" money model here:** Premium connects family bank accounts and **transfers allowance directly to a child's checking or savings account**, US only ([PR Newswire, 2017](https://www.prnewswire.com/news-releases/homey---chores-and-rewards-app-enables-parents-to-transfer-allowance-to-kids-bank-accounts-300447004.html)). Free tier tracks cash payments manually. Both routes are parent-approved.

**4. What users praise:** "This has been the first app that got my kids doing chores consistently, and without me nagging" (App Store). Common Sense Media (age 6+) credits customizable roles, the responsibility/job split, and the savings jars ([review](https://www.commonsensemedia.org/app-reviews/homey-chores-and-allowance)).

**5. What users complain about — this is the damning part.** The iTunes review feed shows a **continuous, unbroken run of onboarding-blocking server errors from July 2023 through June 2026**. Nobody new can get in:
- "Promising Concept, But Completely Unusable" (Nov 3, 2025, 1★): "**Error 400**" prevents progression past setup despite developer claims of fixes.
- "Unusable" (Nov 6, 2025, 1★): server errors during signup, account creation impossible.
- "Constant error message" (Oct 15, 2025, 1★): household creation blocked.
- "Disappointed" (Jan 17, 2026, 1★): can't get past the "Create a Family" screen, repeated error codes.
- "Can't even set it up" (Aug 29, 2025) / "App won't work" (Aug 14, 2025) / "Can't create an account" (Aug 14, 2025) / "It Never Opened" (Jul 28, 2025) — all 1★.
- "So glitchy" (May 26, 2026, 1★): "Such a good app in theory, but every week there's a new problem."
- "Crashes" (Jun 26, 2026, 2★): laggy, crashes when completing chores.
- **Support is dead.** "Poor service" (Nov 6, 2025): login broken, password-reset emails never arrive, **six support messages, no response**. "Warning" (Oct 8, 2025, 2★): premium didn't deliver promised features, **ten support inquiries unanswered**. "Disappointing – please read before investing" (Jul 22, 2023): nonfunctional on 2 of 4 devices, support silent for months, $50 spent.
- **Sync/state bugs between roles.** "Good Idea, very glitchy" (Sep 15, 2025, 2★): **chores visible in the parent UI don't appear in the child UI**. "I really wanted to love this app" (Mar 25, 2025, 2★): profile switching on a shared device fails. "iPad won't switch between profiles" (May 27, 2024) and "Only works if everyone has a device" (May 30, 2024): **you must fully quit and relaunch the app between children on a shared tablet** — which is exactly how most families with young kids actually operate.
- **Data loss.** "Do not use this app" (Feb 20, 2024, 1★): account randomly deleted after one month, paid subscription lost, support unresponsive.
- **Payout rails broken.** "Does not check out to PayPal and visa card" (Nov 30, 2024, 1★).
- Common Sense Media independently notes it "is prone to crashing when using certain features."

**6. Pricing / business model:** Free for up to **3 users** (unlimited devices). Premium via App Store IAP: **$6.99/mo, $59.99/yr**, plus a legacy "Homey Premium" at $4.99 and cosmetic themed packs $0-$4.99. Common Sense recorded an earlier $4.99/mo, $49.99/yr — so roughly a 20-40% increase over time. Bank connection is Premium-gated, which draws its own criticism: "If the bank connection feature is what drives the cost then I would split that out."

**7. Design lesson:** **Steal the responsibility-vs-job distinction** — it's the sharpest product idea in this entire category and costs one boolean. **Avoid two things:** (a) picking a name a hardware company already owns; (b) letting *account creation* be your broken feature. Every other bug loses a user; a broken signup loses every user, forever, and it has been broken here for three years while the developer shipped animated mascots in January 2026.

*Also note the mixed signal: the app IS being updated (iOS v6.2.8, `currentVersionReleaseDate` 2026-01-29, 4.06★ / 2,778 ratings), yet homeyapp.net's footer still reads "© HomeyLabs Inc. @ 2017." Alive, but not tended.*

---

# 4. Sweepy (sweepy.app → sweepy.com) — THRIVING

**1. What it does:** Room-by-room home cleaning schedule that auto-generates a daily task list sized to how much energy you have today. Appsent (US).

**2. Gamification model — the richest in this cohort:**
- **Points by difficulty, 1-3 per task.** Dusting = 1 point; sweeping/mopping = 3. Not arbitrary — tied to effort.
- **Per-room cleanliness meters** with color states and *text phrases* ("It's good enough" → "It's shiny clean").
- **Coins** earned from tasks, spent in an **in-app shop on virtual home decorations/items** — a cosmetic sink, distinct from the points used for scoring.
- **Streaks** for consecutive completion.
- **Household leaderboard.**
- **Timed challenges.**
- **Effort budgeting:** you tell Sweepy how much cleaning effort you have available today and it generates the schedule (Premium). Effort/time calculators exist specifically to balance workload fairly across residents.
- **Parent verification:** an approval step where a parent validates a child's completed task before points are awarded.
- **Crucially: the shop and the leaderboard can both be toggled off.** That is a mature design decision — it acknowledges that gamification is actively repellent to some users.

**3. Reward/payout:** Purely virtual. Coins → cosmetics. No money movement at all.

**4. What users praise (iTunes review feed, verbatim):**
- "Life changing" (Mar 8, 2026, 5★): "I'm one of those late adhd diagnosis adults who have always struggled with basic tasks and the overwhelming shame of being a slob. Sweepy breaks down the tasks of housekeeping for you and then prioritizes them for you. Not knowing where to start is my biggest battle and the ai scheduler picks my tasks for me each day… I'm honestly emotional over how much a difference it's made in 2 weeks."
- "So helpful!" (Jan 18, 2026): "My favorite part is how it gives you daily chores to do based on **how much effort you feel you have to give each day**."
- "ADHD/Autism friendly" (Jan 27, 2026): custom titles, tags, and a comments box for step-by-step instructions, all visible on the room screen.
- "Most affordable!" (Jan 26, 2026): "Pay less than other apps, but free version is still functional unlike other apps."
- r/CleaningTips users comparing head-to-head: "tried both [Sweepy and Tody] and my brain liked Sweepy more" ([r/sweepyapp](https://reddit.com/r/sweepyapp/), [r/CleaningTips](https://reddit.com/r/CleaningTips/comments/1dl4ra5/what_is_the_best_todo_app/)).

**5. What users complain about (verbatim):**
- **Paywall placement is the #1 complaint.** "Unusable without paying monthly" (Jan 8, 2026, 1★): "They charge for EVERYTHING. Oh you want to make a daily to do list? You know, the thing available for free in thousands of apps? Too bad, $5 a month… You want to add your spouse to track chores together? $5 a month… **They think the 15 minutes of work it took me is worth $5 a month? Unreal. Scam app.**" Also "Premium to view your tasks!!" (Nov 12, 2025, 1★), "Need a subscription to use most features" (Jan 2, 2026, 2★), "Overall not bad" (Apr 1, 2026, 3★): "task-sharing requires paid version… defeats the purpose of sharing tasks."
- **Data loss from an account-model bug.** "Should force sign in BEFORE creating a home" (Nov 8, 2025, 1★): "This app doesn't make you sign in/create an account before creating a home, so **I lost everything** when I tried to sign in with my Apple account. Apparently the home I created was not linked to any account… there is no way to log into the previous home because it was never connected to an account." Independently corroborated: "Good intentions but…" (Mar 4, 2026, 2★): "I have re-downloaded the app twice because I'd get everything set up, close the app, go back to it later and **it didn't save any of the rooms or my profile information**."
- **Notification spam that is useless.** "Notifications need work" (Jan 13, 2026, 2★): "the notification is always the same and reads, '**It's time to clean! Ready, Set, Sweep!**' This is not helpful for ADHD to break it down into a small manageable task… It **creates avoidance** to receiving the notices, especially when notified at an unideal time, like while at work… I will most likely be uninstalling this app because **it's creating more anxiety over cleaning than it is helping**."
- **Sync gaps.** "Mostly enjoying this app" (Feb 15, 2026, 4★): "the communication between my phone and iPad doesn't seem to translate to the Apple Watch app… Sometimes it works and sometimes it doesn't sync properly." "Can't get widgets to work" (Nov 6, 2025, 3★) and "the widget is broken" (Jul 10, 2026, 1★): "the widget is completely broken and displays nothing."
- **Clunky recurring-task setup.** "Good concept, not the best execution" (Oct 20, 2025, 3★): "setting chores up is so cumbersome. **You don't get all the settings in the initial set up so you have to go back and edit them one by one** if you want to select a specific day of the week." Plus: no undo during setup; no way to back out of "customize."
- **Multi-user limits in free tier make it single-player.** "good but could be better" (Feb 26, 2026, 3★): "you can only assign a task to yourself not another member in the household so it makes it confusing if you're trying to use this app with multiple people."
- **Meter calibration is wrong.** "'good Enough' isn't good enough" (Feb 18, 2026, 3★): "'It's good enough' should be switched to something like 'halfway there!'… **The room could still be completely trashed and the app is saying 'good enough'**, and you could be a little over half done with work still to do and it says 'its shiny clean'."
- **Hard-coded midnight reset.** "I love this app but!" (Jan 22, 2026): "I work pretty late and like to clean after work… I wish it didn't refresh my list at midnight, because sometimes I'm still cleaning and my list just resets."
- **Vacation mode has latency.** "Most is great - vacation mode" (Jun 22, 2026, 3★): re-enabling causes hours-long scheduling delays that block adding tasks.
- **Cosmetic content misfires.** "Deleting." (Feb 8, 2026, 1★): quit over the first purchasable shop item being a police car. "Ai slop" (May 17, 2026, 1★) and "Has potential if you need gamification" (Jun 11, 2026, 3★) both cite pixelated/AI-looking art.

**6. Pricing:** Free tier is genuinely usable (rooms, tasks, frequencies, last-done tracking). Premium: **$3.99/month or $19.99/year**, 3-day trial that auto-converts. Cheapest in this entire report. Paywalled: auto-generated daily schedule, notifications/reminders, adding household members, sharing.

**7. Design lesson:** **Steal the effort budget** — "how much energy do you have today?" as the scheduling input is the single best interaction in this whole category, and it's what the 5★ reviews actually cite. Also steal the **toggle to disable gamification**. **Avoid two things:** (a) letting a user build state before an account exists — Sweepy loses users permanently to this and it's a pure architecture bug; (b) a single static notification string. A reminder that always says the same thing trains the user to dismiss it, and for the ADHD audience these apps court, it manufactures avoidance.

---

# 5. Tody (todyapp.com) — THRIVING; HIGHEST-RATED APP IN THIS REPORT

LoopLoop (Danish). **4.83★ across 10,574 ratings**, iOS since Jan 29, 2013, last updated **July 7, 2026** (v6.6.6). Genuinely, actively maintained.

*(Aside: mwm.ai and spark.mwm.ai rank highly for Tody and look like a publisher relationship. They are not — the page explicitly states "neither the app nor its developer is affiliated with, endorsed by… MWM." It's an unofficial analytics/SEO aggregator. Don't cite it as a source.)*

**1. What it does:** Replaces the cleaning checklist with a model of how dirty your home actually is right now, and tells you the highest-value thing to clean.

**2 + Extra Question. The dirtiness-decay mechanic, precisely how it works:**

The model is a **per-task decay clock**, not a calendar:

1. You define **Areas** (rooms — plus whole-house, garage, outdoor, and arbitrary custom zones; one reviewer made a "cat" zone for pet care).
2. Each Area holds **Tasks**, and each task carries a **frequency** — but an arbitrary one, not a calendar recurrence. "Every 10 days" is a first-class citizen; there is no snapping to weekly/monthly.
3. From the moment a task is completed, its **"dueness" accrues continuously** as a function of elapsed time over its frequency. It renders as a **color capsule**: green (fresh) → yellow → orange → red (overdue). One App Store reviewer: "the capsule colors keep you in line with what area needs the most attention."
4. Task dueness **aggregates upward** into a room-level dirtiness indicator, so the home screen is a heatmap of where filth is concentrated.
5. Tody then **auto-generates a prioritized list** — the marketing framing is "the tasks that will give you the cleanest home with the least effort," i.e. it's a greedy solver over accumulated dirtiness, not a schedule.
6. **Global effort presets — Relaxed / Standard / Proactive** — shift *all* default frequencies at once. This is the pressure-release valve: one control that re-tunes the entire decay model to your actual standards instead of forcing per-task editing.
7. **"Just Did It"** logs an out-of-band completion and **resets that task's decay clock**, so real life that happened outside the app can be reconciled back into the model. Without this the meter would drift into permanent inaccuracy.
8. **Missed tasks roll forward rather than stacking as overdue items.** There is no "12 overdue" badge of shame — the task just gets redder.
9. **Pause** suspends seasonal tasks entirely (weeding in winter), removing them from the decay model rather than letting them rot red.
10. Gamification layered on top: **Dusty**, a dust-monster mascot you compete against; a **monthly race**; points for completing tasks and beating challenges; household members **check in to claim credit**; and **FairShare**, where a household explicitly agrees and records how responsibility should be split.

**Extra Question — does the decay model actually work long-term?** Honest answer from the evidence: **it wins decisively at onboarding and at "what do I do right now," and it degrades in two specific failure modes.**

*It works, and the testimony is unusually strong.* An occupational therapist prescribed it: [r/adhdwomen](https://reddit.com/r/adhdwomen/comments/1del7re/my_occupational_therapist_recommended_the_app/) — "for managing the executive function of housework." Also [r/adhdwomen "Tody helps me with cleaning!"](https://reddit.com/r/adhdwomen/comments/xy8qyq/tody_helps_me_with_cleaning/) ("break my cleaning chores into small chunks"), [r/homemaking](https://reddit.com/r/homemaking/comments/18giqww/am_i_the_only_one_using_the_tody_app/) ("immensely helpful in breaking housekeeping tasks down into manageable chunks"), [r/CleaningTips "Tody app changed my cleaning life!"](https://reddit.com/r/CleaningTips/comments/pbnk4x/tody_app_changed_my_cleaning_life/), [r/housekeeping](https://reddit.com/r/housekeeping/comments/9boodl/tody_app/) ("HOLY COW IS IT AWESOME!"). App Store reviews call it "life changing" specifically for depression and ADHD. The 4.83★ across 10,574 ratings is not an accident.

*Failure mode 1 — the backlog cliff.* [r/ufyh (Unfuck Your Habitat) "Tody app"](https://reddit.com/r/ufyh/comments/180q1e0/tody_app/) is the key thread: the user reports **initial success, then struggles once tasks backlog significantly**. This is the structural weakness of any decay model. Go away for three weeks and *everything* turns red simultaneously — at which point the meter stops being a prioritizer (its whole value) and becomes an undifferentiated wall of guilt. When all signal is at max, there is no signal. Tody's roll-forward, Pause, and the Relaxed preset are exactly the mitigations for this, but they require the user to *actively re-tune while feeling bad*, which is precisely when they won't.

*Failure mode 2 — the model implies an obligation the user never agreed to.* 1★ "Trash" (Jan 18, 2025): "**this is so inaccurate and you rush us so much we can't be cleaning 24-7**." 2★ "No" (Jul 31, 2025), from a teen: finds it stressful, feels **pressured to clean an entire room at once rather than partial tasks**. Compare Sweepy's identical calibration complaint. A decay meter is an implicit assertion about how clean your home *should* be, and when the default frequencies don't match a user's real standards, the app reads as nagging rather than helping.

*Failure mode 3 — long-tenure navigation decay.* 3★ "useful but missing some core features" (Oct 1, 2024), from a multi-year user: "Used this app for years… Becoming more and more difficult… **Waste so much time trying to find specific tasks**." As the task graph grows over years, find/search becomes the bottleneck. Also 3★ "Gaslighting me" (Jun 7, 2025): completed tasks reappearing as incomplete — the worst possible bug in a trust-based decay model, because it corrupts the one thing the user is relying on.

**3. Reward/payout:** None. Points and Dusty competition are purely intrinsic. No money, no currency, no cash-out. Notably, one confused kid left a 3★: "I just wish I knew how long it takes to get points" — the points aren't wired to anything, and at least one young user expected them to be.

**4. What users praise:** See above, plus: arbitrary frequencies, the pause button, the flexibility to model any household, and the color capsules as an at-a-glance prioritizer.

**5. What users complain about (verbatim):**
- **The one-time-purchase → subscription transition.** Tody was historically **a $6.99 one-time purchase with no subscriptions and no ads** ([r/Adulting, 2019](https://reddit.com/r/Adulting/comments/an2414/im_going_to_recommend_you_all_a_cleaning_app_that/)). Today it's seat-priced subscriptions. The reviews are still angry about it: 1★ "Monthly fee for premium" (Feb 22, 2024) — expected a one-time purchase, found a subscription. 1★ "Want my money back" (Jan 6, 2025): "**Making every user pay to delegate tasks and see tasks assigned to them is confusing and misleading.**" 1★ "Not couple friendly" (Apr 21, 2025): "**You literally have to pay monthly to add one person**" — while conceding the app is "VERY slick."
- **Data loss on the exact action the paid tier exists for.** 1★ "All my tasks disappeared" (v6.5.3): "As soon as I **shared it to my family all the tasks disappeared**." 2★ "Love this app but Datasync ruined it" (Feb 4, 2025): app crashes during data migration — "this is a great app but this bug made it so I can't use it."
- **No cross-platform account migration.** 1★ "Don't change phones" (Jul 4, 2025): could not move the account when switching to Android, and is **keeping an old iPhone alive purely as a Tody device** — describes it as "a ticking time bomb." This is a serious sync architecture failure and directly answers your multi-device question.
- **Support silence.** 1★ "Unable to access, support requests ignored" (Apr 4, 2025): locked out after logout, "I have reported this to Tody and a week later I still haven't received a response." 1★ "App No Longer Stays Open" (Mar 28, 2025), from a long-time premium subscriber: crashes constantly, "I sent an email about this and got no response. I used to love the app, but now it is useless."
- **Feature removal and paywall creep.** 2★ "Would give 5 star if they restored the feature": "they **removed the daily option to see what was completed**" — monthly-only now. 3★ "Love this app, but..": "**Vacation mode should not be behind a paywall**" — i.e. the escape hatch from the decay model's guilt is itself monetized. 2★ "Cannot change list names": lost the ability to rename lists without recreating them.
- **Accessibility behind the paywall.** 1★ "Not visible": "The color scheme of this app is horrible, white on blue, and **you have to pay if you want to change it**" — unusable for users with vision problems unless they subscribe. For an app whose core UI *is* color-coding, gating theme control is a genuine accessibility problem.
- **Notifications.** 3★ "Needs customizable notifications": "I want to receive notifications every time a task is about to be due" — the exact opposite of Sweepy's complaint, and worth noting: nobody in this category has gotten notifications right.
- **Multi-user assignment broke.** 2★ "Stopped working": "I have used this for several years and today it stopped working. **I was using the feature to assign different tasks to different participants and now it doesn't work.**"
- Widget enable/disable loop bug (3★, Oct 5, 2025); no iPad landscape; no Apple Watch app.

**6. Pricing:** Free tier is fully functional for a single user, including automated planning and gamification — this is why it's beloved. Premium is **seat-priced annually**: **Premium Solo $9.99 · Premium+ Duo $24.99 · Premium+ Family $39.99 · Premium+ Team $79.99**, with a 30-day trial. Sync is the paid feature.

**7. Design lesson:** **Steal "Just Did It" and Pause.** Every decay model must have a cheap way to reconcile reality back into the model, and a way to remove a task from the model without deleting it. Without both, the meter drifts into being wrong, and a wrong guilt-meter gets deleted. **Steal the global Relaxed/Standard/Proactive dial** — one control that re-tunes every frequency is how you make a decay model survive contact with a user whose standards differ from your defaults. **Avoid** charging per seat for the multiplayer feature in an app whose entire premise is a shared household — "you literally have to pay monthly to add one person" is the most repeated criticism, and the Duo tier at $24.99 costs 2.5x Solo for one extra person.

---

# 6-9. Currently-thriving apps discovered in search

## Chorsee (Boring But Good LLC) — the anti-gamification outlier

**4.58★ / 11,387 ratings · updated 2026-04-08 · live since Apr 2022 · [App Store](https://apps.apple.com/us/app/chorsee-chores-tracker/id1611068600)**

1. **What it does:** A clean, opinionated chore chart + allowance ledger for families.
2. **Gamification model: it explicitly refuses to have one.** From the App Store listing: *"We believe that adding coins, badges, or games to our app is a false motivator that doesn't last… hard work and discipline can carry their own sense of reward."* What it has instead: color-coded chores with icons, flexible schedules (daily/weekly/monthly/specific days/alternating), **assignment modes — one person, rotate between members, or open to anyone**, subtasks, notes, reminders, optional photo proof, home-screen widget, dark mode.
3. **Reward/payout:** Families pick **Allowance / Points / No Rewards** at setup. It's a **virtual ledger only** — no bank or card integration by design. Chore values auto-credit a balance; when you hand over real cash you **manually deduct** the equivalent from the virtual balance. Parents also configure rewards with prices so kids can save toward them.
4. **Praise:** Widely called the best-looking app in the category; parents cite ease of use.
5. **Complaints (iTunes feed):** The most striking pattern is **kids review-bombing it** — "Made me have to do chores" (Jul 29, 2026, 1★): "I hade to clean my room everyday for $0.50." "ABSOLUTE GARBAGE" (Jun 30, 2026, 1★): "Why do I have to deal with an outrageously annoying system that my parents have forced on me when I can be independent… If I forget to check off a chore, 'Welp you don't get the points because it's your responsibility to check it off.'" And the honest engagement verdict, "My mom loves it" (Jun 19, 2026, 2★): "**it's only fun for like a day and then it just gets boring**." Real parent complaints: "Used to be good" (Jul 28, 2026, 2★): "This app used to be great, creator was willing to work on issues. Now **the chores between 5 kids are always uneven**, which defeats the purpose of the app. I reached out months ago. And no response." Plus trust concerns — kids can check off chores they didn't do — and paywall complaints.
6. **Pricing — most expensive in this report:** **$8.99/mo · $39.99/yr · $119.99 lifetime**; family plan **$89.99/yr · $224.99 lifetime**. Solo-developer app at premium pricing.
7. **Lesson:** The **lifetime tier** is the interesting move — it's the direct answer to the "what happened to one-time-cost apps?" complaint that hits Sweepy and Tody. But note the counter-evidence: the anti-gamification stance did *not* prevent the "boring after a day" outcome. **Gamification isn't why kids quit — being conscripted is.**

## Joon (Joon App, Inc) — heaviest gamification, worst billing reputation

**4.68★ / 6,556 ratings · updated 2026-07-11 · live since Jun 2020 · [App Store](https://apps.apple.com/us/app/joon-kids-adhd-chore-tracker/id1482225056)**

1. **What it does:** Chore/routine tracker for kids 6-12 with ADHD, ASD, ODD, anxiety or depression, wrapped in a full RPG.
2. **Gamification model — the most elaborate here.** Parents assign tasks as **Quests**. Kid completes → **parent reviews and approves** → kid receives **coins + experience points**. Coins are spent caring for a **"Doter,"** a virtual pet the child chooses, feeds, washes, dresses, and grows. XP levels the child up and **unlocks new worlds/lands**. The full loop is: real-world task → parental verification → dual currency (coins for the pet economy, XP for progression) → nurturing mechanic → world unlock. This is the only app in the report with a genuine two-currency game economy.
3. **Reward/payout:** **No real money at all.** The reward is entirely the pet and the progression.
4. **Praise:** The pet-care loop demonstrably motivates 6-11 year olds; heavily recommended in ADHD-parenting contexts.
5. **Complaints — severe and clustered:**
   - **Billing after cancellation, repeatedly.** "Cancelled-still billed" (Feb 9, 2026, 1★). "They keep charging your account" (Mar 9, 2026, 1★): "I've canceled my subscription and I continue to get charged. This app is a rip off." "Canceled twice and still getting billed for it!" (Jul 22, 2025): "I cancelled it now twice and have still gotten charged $89.99 AGAIN." "Scam!!!!" (Aug 9, 2025): "I am getting charged $90 on my bank account **without any form of authorization**." "Frustrating" (Mar 1, 2026): auto-charged a full year after trial with no reminder.
   - **Monthly plan removed.** "Can subscribe monthly" (Jul 19, 2026, 1★): "I don't have **$169** to subscribe for a year. **There used to be an option to subscribe monthly.** We can't use this app because of this."
   - **Updates destroying kids' progress — the cardinal sin for a game economy.** "New update is trash" (Dec 5, 2025, 1★): "the new update is trash, **she lost half her dotors**… she hates the app now." "The updates upset my kids!" (Nov 25, 2025, 1★): "The updates this fall **ruined everything**… We are looking for a different app."
   - **The two-week problem, stated outright.** "Great theory, kids abandoned after 1 month" (Jul 29, 2025, 2★): "it didn't stick for my family… **I was back in nag mode**." And "Not even kind of worth the money" (Aug 5, 2025, 2★): "My son never remembers to use it… it's boring."
   - **Ages out fast.** "Not Great For Older Kids or Tweens" (Jun 28, 2025, 2★): the virtual pet was "insulting to our 12yo," and **setup took 4 hours before they discovered the incompatibility**.
   - **Parental admin overhead, from the exact audience it targets.** "Tedious and illogical" (Nov 4, 2025, 2★): "**As a parent with ADHD, it takes too much focus for me to benefit from.**" That is the most important review in this entire report.
   - Stagnation: "Pretty Good, But Not Improving" (Jan 17, 2026, 3★): "missing basic organizing for multiple kids… **no changes have been made in several years**."
6. **Pricing:** Free tier can't even approve tasks. All Access IAPs range **$12.99 to $149.99**; commonly cited at ~$89.99/yr, with users reporting $169/yr in 2026 and the monthly option withdrawn.
7. **Lesson:** **Steal the parent-approval gate before currency is minted** — it makes the economy trustworthy. **Avoid** ever letting an update destroy accumulated game state; in a motivation app, the kid's Doter collection *is* the product, and losing it converts your most engaged user into your loudest detractor. And note the meta-lesson: an ADHD app that requires sustained parental executive function to operate is self-defeating.

## Nipto (Nipto) — weekly-reset competition

**4.70★ / 851 ratings · updated 2026-05-31 · live since May 2020 · [App Store](https://apps.apple.com/us/app/nipto-split-chores/id1504877473)**

1. **What it does:** Turns splitting chores among partners, roommates, or family into a weekly competition.
2. **Gamification model — the mechanic worth studying:** Every completed chore earns points. Everyone competes across the week. **At the end of the week a winner is declared and claims a reward — then all scores reset to zero and a new week begins.** Two modes: competition, or personal goal (for households where competition is toxic). Contribution tracking makes each person's share visible — which is really a *fairness-argument-settling* tool disguised as a game. **Bonus points** can be granted to say thank you. Kid accounts get custom point goals.
3. **Reward/payout:** Virtual points; the weekly reward is whatever the household agrees on. No money rails.
4. **Praise:** High rating, and the weekly reset is genuinely well-suited to roommate/partner dynamics.
5. **Complaints:** Low review volume (851) limits evidence. Primary friction is the free tier cap of **5 recurring scheduled task groups**.
6. **Pricing:** Freemium, 5 recurring task groups free, then premium.
7. **Lesson to steal — the weekly reset is the direct antidote to Tody's backlog cliff.** A score that zeroes every Monday means **you can never be permanently behind**. Cumulative-debt systems (decay meters, lifetime point totals) punish the lapsed user and drive churn precisely at the moment they were going to come back. Bounded, repeating seasons let them return at zero.

## BusyKid — real money, real rails

1. **What it does:** Chores → weekly payday → real debit card for kids.
2. **Gamification:** Minimal by design. The motivation is the money.
3. **Reward/payout — the most real of anything here:** Chore completion feeds a **weekly allowance payout**, automatically split into **Save / Spend / Share** buckets. Ships a **Visa debit card**, supports **real stock investing** for older kids, and **charitable giving** ([kidsmoney.org review](https://www.kidsmoney.org/parents/money-management/busykid-review/), [Finder](https://www.finder.com/kids-banking/busykid-prepaid-card)).
4. **Praise:** Best all-in-one value if you want card + investing + chores; the three-bucket split is a genuinely good financial-literacy primitive.
5. **Complaints:** **3.5★ on the App Store — the lowest here** — with a large mass of 1★ reviews. General category critique is that it only makes sense once kids are ~8+ and actually care about money.
6. **Pricing:** **$48/yr via ACH, $49.74/yr via card (~$4/mo)**, 30-day free trial. Competitive set: Greenlight $5.99+/mo, FamZoo $5.99/mo, GoHenry/Acorns Early $4.99+/mo, Modak free ([Modak comparison](https://www.modakmakers.com/learning/chores/best-kids-debit-cards-for-chores)).
7. **Lesson:** **Steal Save/Spend/Share.** Splitting the payout three ways at the moment of earning teaches more than the payout itself, and it costs nothing to implement. **Avoid** assuming money rails equal satisfaction — the app with real money has the *worst* rating in this report, because adding a card adds KYC, funding failures, and support load that a points app never faces.

---

# Cross-cutting answers to your specific questions

## Which have DIED, and what are the post-mortems?

**OurHome — dead, no announcement.** The canonical case. Last Android update **Oct 24, 2020**; iOS delisted (lookup API returns nothing, store URL 404s); unpublished from Google Play around **Sept 28, 2023**; ourhomeapp.com now refuses connections; [AlternativeTo marks it discontinued](https://alternativeto.net/software/ourhome/about/). Users report being locked out since September 2023 with unanswered support mail. There is **no post-mortem, no shutdown notice, no data export** — the developer simply stopped. Android rating decayed to 3.2★ as it rotted.

**Two things about the OurHome aftermath are worth more than the death itself:**

1. **The brand became squattable.** A brand-new, unrelated app now occupies the name on the App Store: **"OurHome by Elusios,"** seller **Rafael Lermitte**, released **Oct 21, 2025**, v1.8.0 as of Jul 16 2026, 64 ratings, 4.19★ ([App Store](https://apps.apple.com/us/app/ourhome-by-elusios/id6753957205), Android `com.elusios.ourhome`). It is a shopping-list + task-list app, not the original. **Anyone searching for OurHome now finds a stranger's app.** This is why several summaries of "OurHome's status" are contradictory — they're conflating two unrelated products with the same name. Watch for this: it's the same failure as Homey's name collision, arriving after death instead of before.
2. **The corpse is an SEO goldmine.** At least eight competitor-operated content farms rank for "OurHome alternative," and one (getourplace.app) is a product apparently built specifically to capture the refugees, complete with the tagline "OurHome stopped working in 2022. OurPlace brings back the family organization app you loved." A dead app with a loyal base is now a *customer acquisition channel*.

**ChoreMonster — dead, ~2017-2018.** The earlier generation. ChoreMonster ([Wikipedia](https://en.wikipedia.org/wiki/ChoreMonster)) rebranded to **Familytech** and expanded into a suite — **Mothership** (parents), **Landra** (teens), **HoneyDo** ([Forbes, 2016](https://www.forbes.com/sites/curtissilver/2016/08/30/tuesday-app-roundup-manage-your-family-with-familytech-and-save-with-shopsavvy/)). By 2018 the website was gone, social profiles had been dark for about a year, and the apps vanished from Google Play ([Family Tech post-mortem](https://familytechzone.com/what-happened-to-choremonster/)). Reddit caught the decline live: [r/Parenting](https://reddit.com/r/Parenting/comments/ad74aw/recommendation_for_a_chore_chart_app/) — "ChoreMonster/Mothership but it's currently too glitchy to be useful." **The pattern: one working app fragmented into four half-maintained apps, then all four died.**

**Homey — zombie, not dead.** Still shipping (Jan 29, 2026 update), still charging, but new-user signup has been throwing server errors continuously since mid-2023 and support does not reply. Alive by version number, dead by function.

**S'moresUp — pre-succession.** Not dead. But iOS hasn't shipped since Oct 2025 while the same company ships "It's a Family Thing!" monthly and raised S'moresUp's price 100% in twelve months. The historical pattern (ChoreMonster→Familytech) says this is what the year before the end looks like.

## Which have real multi-user/multi-device sync?

**Solid:** **Chorsee**, **Nipto**, **BusyKid**, **Joon** (approval flow requires it and it works).

**Works but paid, and with a specific sharp edge:** **Tody** — sync is the paid feature and it's seat-priced ($9.99 solo → $24.99 for two). Two failure reports matter: tasks vanishing at the moment of first share ("As soon as I shared it to my family all the tasks disappeared"), and **no cross-platform account migration** — a user switching iOS→Android could not bring their account and is maintaining a dead iPhone as a Tody appliance.

**Works but paid, with a data-loss bug:** **Sweepy** — household members are Premium-only, and there's a real architecture flaw where a home created before sign-in is **orphaned and unrecoverable** once you authenticate. Apple Watch and widget sync are unreliable.

**Works but degraded:** **S'moresUp** — syncs, but users report cross-platform Android↔Apple reward desync, constant kid logouts requiring re-entry of three credential sets, and stale data requiring manual refresh or app kill.

**Fails:** **Homey** — parent-visible chores don't appear in the child's view; shared-tablet profile switching requires a full app relaunch between children; and family creation itself frequently 400s. **OurHome** — no sync, no servers, no app.

**Nobody has solved notifications.** Sweepy's are a single static string that trains avoidance. Tody's lack per-task due alerts. S'moresUp sends duplicates for the same task with no way to disable them. Homey sends alerts pointing to information the user then can't find in the app. This is the most obvious unclaimed ground in the category.

## The mechanics I'd actually steal, ranked

1. **Sweepy's effort budget** — "how much energy do you have today?" as the scheduling input, not the calendar.
2. **Nipto's weekly reset** — bounded seasons mean you can never be permanently behind. This is the fix for every decay/streak system's churn cliff.
3. **OurHome's minutes-as-points** — self-calibrating values, zero parental judgment required.
4. **Homey's responsibility-vs-job boolean** — one flag that resolves the entire "should I pay my kid to be a family member" tension.
5. **Tody's "Just Did It" + Pause + global Relaxed/Standard/Proactive dial** — the three controls that keep a decay model from becoming a guilt machine.
6. **S'moresUp's Rotate/Compete/Collaborate chore types** — model relationships between people, not just assignments to people.
7. **BusyKid's Save/Spend/Share auto-split** — free to build, teaches more than the payout.
8. **Sweepy's toggle to disable the shop and leaderboard** — respect that gamification repels a real fraction of users.

## The mechanics I'd avoid

Charging per seat for the multiplayer feature in an inherently multiplayer product (Tody's most-repeated complaint). Letting state exist before an account does (Sweepy's unrecoverable orphaned homes). Breaking account creation and leaving it broken for three years while shipping mascots (Homey). Shipping updates that destroy accumulated game state (Joon's lost Doters). Putting accessibility settings behind the paywall of an app whose UI *is* color (Tody). A single static notification string. Fragmenting one working app into four (ChoreMonster). And building a free app with a mandatory backend and no revenue (OurHome).

## The finding that cuts across every app

**Kids quit at roughly the same rate regardless of gamification depth.** Joon has a two-currency RPG with virtual pets and world unlocks: *"Great theory, kids abandoned after 1 month."* Chorsee explicitly refuses to gamify at all: *"it's only fun for like a day and then it just gets boring."* Tody's own gamification produced a confused 3★ from a kid who couldn't tell what the points were for. S'moresUp: *"child lost interest quickly."*

The differentiator in the reviews isn't the mechanic — it's **who the app is actually for**. The unambiguous 5★ reviews across Sweepy and Tody come overwhelmingly from **adults managing their own executive function** (ADHD, late diagnosis, depression, SAHM workload), not from parents managing children. When these apps are used as self-directed scaffolding, they work and people call them life-changing. When they're used as an enforcement layer imposed on another person, the app becomes the thing the kid resents, and the parent ends up "back in nag mode" with a subscription. If you're building here, that's the fork in the road worth choosing deliberately.
