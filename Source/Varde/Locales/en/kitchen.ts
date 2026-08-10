/*
 * The kitchen — what the household is eating, and who is planning it.
 *
 * The module exists to answer one question, and the phrasing has to keep it answerable by whoever
 * is standing at the tablet: "what's for dinner" is asked by everybody in the house, so the
 * `/house/meals` side is written for anybody, while the planner on `/parent/kitchen` may be denser.
 *
 * ⚠ The voice rule that binds this whole file, from NEURODIVERGENCE.md §4.10: **drop the second
 * person.** "Dere har ikke spist hvit fisk denne uka" is a comment about the family; "Hvit fisk:
 * sist for fire uker siden" is a fact about the record. Same information, no addressee, no implied
 * should. Every observation string below is `<Subject>: <fact>.` for exactly that reason, and a
 * sentence with a *you* in it does not belong anywhere in this module.
 */
const kitchen = {
    nav: {
        /** The `/house/meals` pill — what is on the table this week. */
        meals: 'Meals',
        /** The `/house/usually` pill — what this house has a history of eating. */
        usually: 'Usually',
        /** The `/parent/kitchen` pill — where the week is planned. */
        planner: 'Meal plan',
    },

    /**
     * The shortlist at the top of `/house/meals`.
     *
     * ⚠ Same voice rule as the observations below it: no addressee, no implied should. "Sist for ni
     * uker siden" is a fact about the kitchen book; "dere har ikke hatt fårikål på ni uker" is a
     * comment about the family. The two empty states say what is missing from the *record* —
     * dinners, or tags — because neither is a shortcoming of the household.
     */
    tonight: {
        /** Names the day and the filter, so no row has to carry a "makes itself" chip. */
        heading: 'Tonight: something that makes itself',
        /** Under the heading, for a parent. The whole row is the control; this is what it does. */
        tapToPlan: 'Tap one to put it on tonight.',
        /** The shortlist has not arrived yet. */
        loading: 'Reading the kitchen book',
        /** Nothing is written down at all. The answer is to start the book, not to eat differently. */
        bookEmpty: 'No dinners in the kitchen book yet.',
        /**
         * There are dinners, and none of them carries the tag.
         *
         * The state every household is in on the day it starts, and for a good while after — the
         * registry is filled in as the household learns.
         */
        nothingTagged: 'Nothing in the kitchen book is tagged as making itself yet.',
        /**
         * How long it has been, in one line under the name.
         *
         * ⚠ `never` is not a gap of unknown length. A dish written down and never cooked has no
         * number to print, and `LastHad` is what says so — read it before `weeks`.
         */
        since: {
            never: 'Never written up',
            plentyOfLately: 'On the table this week',
            oneWeek: 'Last time a week ago',
            weeks: 'Last time {weeks} weeks ago',
        },
        /** The accessible name on a row, which is the whole tap target. */
        planItLabel: 'Put {name} on tonight',
        /** Said once a dish is on the calendar, so the tap is never answered with silence. */
        planned: '{name} is on for tonight.',
        /** A refusal that arrived with nothing in it. */
        failed: 'That did not go on the calendar.',
    },

    week: {
        title: 'This week',
        /** The seven days the grid is showing, filled with two formatted dates. */
        range: '{from} – {to}',
        /** The heading over a day's intentions. */
        planned: 'Planned',
        /** The heading over what actually happened. Past tense, and never compared to the line above. */
        made: 'We had',
        previous: 'Week before',
        next: 'Week after',
        thisWeek: 'This week',
        /** Marks the column for today, so a glance finds it without counting. */
        today: 'Today',
        /**
         * An empty day.
         *
         * A gap is the point of this view — `Calendar.cs` keeps all seven days precisely so Thursday's
         * emptiness is visible — so it is named rather than left blank.
         */
        nothingPlanned: 'Nothing planned',
        nothingMade: 'Nothing written up',
        /** The whole week has not arrived yet. */
        loading: 'Reading the week',
        /** Nothing at all came back — a projection that has not caught up, not a crash. */
        noWeekYet: 'No week to show yet',

        /**
         * The row of seven day tiles the wall tablet shows instead of seven columns.
         *
         * Worded exactly as `calendar.week.strip` is, because the two weeks are deliberate siblings
         * and a household reading them a pill apart should not have to learn two vocabularies.
         * Presence, never a count — see the note in the calendar tree for why.
         */
        strip: {
            /** Accessible name for the row itself. */
            label: 'The seven days',
            /** One tile, when something is planned or was made that day. */
            day: '{weekday} — something on',
            /** One tile, when the day is still open. The gap is what this view is for. */
            dayFree: '{weekday} — nothing on',
        },
    },

    /**
     * The observation strip.
     *
     * ⚠ Composed as `{subject}: {fact}` — never a sentence with a person in it. There is no `warning`
     * tone and none may be added: `ObservationTone` stops at `suggestion`, and `ObservationKind` has
     * `plentyOfLately` and `notForAWhile`, never `tooMuch` or `missing`. A red or amber treatment
     * here would reintroduce the verdict the enum was shaped to exclude.
     */
    balance: {
        heading: 'The record',
        /**
         * Below `TaggedDinnersBeforeNoticing`.
         *
         * Says the engine has not started, which is different from saying all is well. `describedDinners`
         * exists on the read model for exactly this distinction.
         */
        notStartedYet: 'Ten described dinners are needed before anything is noticed. So far: {count}.',
        /** Ten or more on record and nothing stood out. Silence is the normal week. */
        nothingToNotice: 'Nothing stands out this week.',
        line: '{subject}: {fact}',
        subject: {
            whiteFish: 'White fish',
            oilyFish: 'Oily fish',
            meat: 'Meat',
            /** ⚠ "Meat-free", not "Vegetarian" — the approved copy, and a description of the dinner. */
            vegetarian: 'Meat-free',
        },
        fact: {
            plentyOfLately: '{count} of the last seven dinners.',
            noneYetThisWeek: 'not yet this week.',
            notForAWhile: 'last time {weeks} weeks ago.',
        },
    },

    dish: {
        name: 'What we call it',
        ingredients: 'What goes in it',
        /** Shown in a dish sheet where the household never wrote the ingredients down. */
        noIngredients: 'Nothing written down',
        /** A dimension nobody has filled in. A statement about the record, not about the dish. */
        notSaid: 'Not said',
        kindLabel: 'What sort of thing it is',
        kind: {
            dinner: 'Dinner',
            baking: 'Baking',
            drink: 'Drink',
            /** `Procedure`. Surdeigsmating, brining, curing — the method is the whole content. */
            procedure: 'Steps, not a plate',
        },
        effortLabel: 'How much work',
        effort: {
            quickFix: 'Quick',
            ordinary: 'Ordinary',
            aheadOfTime: 'Start early',
            project: 'A project',
        },
        /** A second axis from effort: fårikål is three hours long and ten minutes of work. */
        attentionLabel: 'Needs someone there',
        attention: {
            handsOn: 'Needs watching',
            makesItself: 'Makes itself',
        },
        dietLabel: 'What it leaves out',
        diet: {
            vegetarian: 'Vegetarian',
            vegan: 'Vegan',
        },
        occasionLabel: 'When it suits',
        /**
         * The seven single occasions.
         *
         * `Occasion.holidays` is deliberately absent: it is the named combination of Christmas, Easter
         * and 17. mai rather than an eighth thing, so offering it as a tick would let one dish carry
         * the same fact twice, and printing it beside its three parts would say the same thing four
         * times. `kitchenTags.ts` decomposes a mask into these seven and nothing else.
         */
        occasion: {
            everyday: 'Everyday',
            weekend: 'Weekend',
            guests: 'Guests',
            christmas: 'Christmas',
            easter: 'Easter',
            seventeenthOfMay: '17. mai',
            birthday: 'Birthday',
        },
        mainIngredientLabel: 'What it is built on',
        /**
         * The eight single proteins.
         *
         * `Fish`, `Seafood` and `Meat` are absent for the same reason `holidays` is — they are named
         * combinations the balance rules test against, not things a parent ticks.
         */
        mainIngredient: {
            whiteFish: 'White fish',
            oilyFish: 'Oily fish',
            shellfish: 'Shellfish',
            chicken: 'Chicken',
            beef: 'Beef',
            pork: 'Pork',
            lamb: 'Lamb',
            game: 'Game',
        },
    },

    register: {
        title: 'Add to the kitchen book',
        retagTitle: 'Change the tags',
        open: 'Add a dish',
        /** The suggestion chrome. It must read as a proposal, never as a decision. */
        suggested: 'Suggested — untick anything that is wrong',
        save: 'Add it',
        saveTags: 'Save the tags',
        cancel: 'Not now',
        /** A refusal that arrived with nothing in it. The control must never stop and say nothing. */
        failed: 'That did not save.',
    },

    plan: {
        add: 'Plan something',
        move: 'Move it',
        clear: 'Take it off',
        chooseDay: 'Which day',
        chooseDish: 'Which dish',
        /** Header of the sheet a parent opens off one planned entry. */
        entryTitle: 'Planned: {name}',
        failed: 'That did not go on the calendar.',
        moveFailed: 'That did not move.',
        clearFailed: 'That did not come off.',
    },

    make: {
        writeUp: 'Write up what we had',
        chooseDish: 'What did we have',
        save: 'Write it up',
        failed: 'That did not get written up.',
    },

    planner: {
        title: 'Meal plan',
        subtitle: 'The week, and the kitchen book behind it',
        weekHeading: 'The week',
        registryHeading: 'The kitchen book',
        /** The registry has nothing in it yet. */
        registryEmpty: 'No dishes written down yet',
        /** A dish row opens its sheet. */
        openDish: 'Open {name}',
        dishTitle: '{name}',
        /** Above the three immutable facts in a dish sheet. §5 of the design brief: none is editable. */
        fixed: 'Set when it was written down',
        retag: 'Change the tags',
        close: 'Close',
        /** The registry is still loading, or the observable has not pushed yet. */
        loading: 'Reading the kitchen book',
    },

    usually: {
        heading: 'What we usually have',
        atThisTimeOfYear: 'Around now, other years',
        notForALongTime: 'Not for a long time',
        mostOften: 'What we have most',

        /**
         * The fourth list's heading, naming the occasion it is answering about.
         *
         * The em dash rather than a preposition on purpose: `{occasion}` is filled from
         * `dish.occasion`, whose values are capitalised nouns because they are also drawn as chips,
         * and "…have at Jul" would put a capital in the middle of a Norwegian sentence.
         */
        forOccasion: 'What we usually have — {occasion}',
        /** The one control the fourth list costs on the fifty weeks nobody is asking. */
        chooseOccasion: 'Another occasion',
        /**
         * The accessible name on that control.
         *
         * The visible label cannot carry the current occasion — it would change width every time
         * the household picked a longer word — so the name says it instead.
         */
        chooseOccasionLabel: 'Choose another occasion. Showing {occasion}.',
        /** The picker's title. */
        whichOccasion: 'Which occasion',
        /** Under it. Says out loud that the answer may be more than one — that is what the mask buys. */
        severalOccasions: 'Tick more than one to ask about them together.',
        /** Confirms the picker. */
        showOccasion: 'Show these',
        /** ⚠ `timesMade === 0` → never print `lastMadeOn`; it is a sentinel, not a day. */
        neverMade: 'Never written up',
        lastMade: 'Last time {weeks} weeks ago',
        lastMadeThisWeek: 'Last time this week',
        timesMade: '{count} times',
        onceMade: 'Once',
        /** One of the three lists came back with nothing in it. */
        nothingYet: 'Nothing here yet',
    },
} as const;

export default kitchen;
