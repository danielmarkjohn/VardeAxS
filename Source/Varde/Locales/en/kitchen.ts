/*
 * The kitchen — what the household is eating, and who is planning it.
 *
 * The module exists to answer one question, and the phrasing has to keep it answerable by whoever
 * is standing at the tablet: "what's for dinner" is asked by everybody in the house, so the
 * `/house/meals` side is written for anybody, while the planner on `/parent/kitchen` may be denser.
 *
 * Only the navigation labels exist so far; the screens themselves fill this in.
 */
const kitchen = {
    nav: {
        /** The `/house/meals` pill — what is on the table this week. */
        meals: 'Meals',
        /** The `/parent/kitchen` pill — where the week is planned. */
        planner: 'Meal plan',
    },
} as const;

export default kitchen;
