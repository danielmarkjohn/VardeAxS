/*
 * Lister og husoppgaver.
 *
 * De to halvdelene bor i hver sin skjermflate, og ordene sier det: en handleliste er noe familien
 * holder sammen på `/house/lists`, mens en husoppgave er arbeid en forelder deler ut, så tavla for
 * dem ligger på `/parent/tasks`.
 */
const planning = {
    nav: {
        lists: 'Lister',
        list: 'Liste',
        /*
         * «Gjøremål», ikke «Oppgaver». Sistnevnte er allerede opptatt av `parent.nav.chores`, og to
         * pilerader som begge sier «Oppgaver» om to helt forskjellige ting er ikke til å tyde.
         */
        tasks: 'Gjøremål',
    },
} as const;

export default planning;
