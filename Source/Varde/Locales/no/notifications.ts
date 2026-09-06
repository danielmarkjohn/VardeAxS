/*
 * Hva huset har fått beskjed om, og hva det vil høre om.
 *
 * Innboksen ligger på `/house/inbox`, fordi det å få vite hva som har skjedd ikke er administrasjon
 * — et barn som hører at oppgaven ble gjort opp, er varselet som virker.
 *
 * ⚠ Setningen som sto her, om at innstillingene hører hjemme på `/parent/settings`, var feil og
 * kostet et barn sine egne innstillinger. Innstillingene ligger nå på `/house/inbox/settings` — se
 * den engelske kommentaren for hele resonnementet.
 *
 * Merket med antall uleste hører ikke hjemme her: det tegnes av `HouseShell` og ligger sammen med
 * resten av skjermflatens tekster i `app.house.nav`.
 *
 * Tonen er den samme som i det engelske treet: hver setning forteller om noe som har skjedd. Ingen
 * teller opp noe noen ikke rakk, ingenting er forsinket, og ingenting maser. Se den engelske
 * kommentaren og `Planning/design/NOTIFICATIONS.md` §2.
 */
const notifications = {
    nav: {
        inbox: 'Innboks',
        settings: 'Varsler',
    },

    inbox: {
        title: 'Hva som har skjedd',
        subtitle:
            'Ingenting her kommer av seg selv. Det ligger og venter til du ser etter.',
        looking: 'Ser etter …',
        waitingOne: 'Én ting venter',
        waitingMany: '{count} ting venter',
        clearAll: 'Legg alt bak meg',
        clearing: 'Legger det bort …',
        markGroupRead: 'Legg dette bak meg',
        expand: 'Vis hver enkelt',
        collapse: 'Vis færre',
        linesHeading: 'Hver enkelt for seg',
        partial: 'Bare linjene som vises her, kan legges bort.',
        empty: {
            title: 'Ingenting venter',
            description: 'En tom innboks er en god dag.',
        },
        failed: 'Det gikk ikke gjennom. Prøv igjen om litt.',
    },

    group: {
        choreCompleted: {
            one: '{name} gjorde en oppgave',
            many: '{name} gjorde {count} oppgaver',
        },
        rewardClaimed: {
            one: '{name} valgte seg noe',
            many: '{name} valgte seg {count} ting',
        },
        /**
         * Den ene typen som ikke kan sies i én setning.
         *
         * «{name} fikk betalt» sto her før og var usant hver gang pengene gikk rett i sparegrisen.
         * De to måtene svarer på hvor pengene er nå, og det er to forskjellige fakta om barnets egne
         * penger. Ordene er de samme som på utbetalingsskjermen, så en forelder kan peke på nettbrettet
         * og vise at det står det samme begge steder.
         *
         * ⚠ Ingen av setningene skal navngi et sted. Sparegrisen, kontoen og konvolutten er alle
         * `savings`, så «i sparegrisen» ville være skjermen som fant på den ene opplysningen ingen
         * skrev ned. ⚠ Og ingen sum akkumuleres: appen får aldri vite når noe tas ut igjen.
         */
        rewardSettled: {
            cash: {
                one: '{name} fikk penger i hånda',
                many: '{name} fikk penger i hånda {count} ganger',
            },
            savings: {
                one: '{name} fikk penger satt til side',
                many: '{name} fikk penger satt til side {count} ganger',
            },
            /**
             * `SettlementKind.none` — hvert oppgjør som ble skrevet ned før huset kunne si hvordan.
             * Sier det som faktisk er kjent, og ikke mer. Ikke en feil, og aldri en gjetning.
             */
            unrecorded: {
                one: 'Et oppgjør ble skrevet ned for {name}',
                many: '{count} oppgjør ble skrevet ned for {name}',
            },
        },
        memberJoined: {
            one: '{name} ble med i huset',
            many: '{name} ble med i huset',
        },
        memberSteppedBack: {
            one: '{name} trådte tilbake fra huset',
            many: '{name} trådte tilbake fra huset',
        },
        memberRejoined: {
            one: '{name} kom tilbake til huset',
            many: '{name} kom tilbake til huset',
        },
        taskAssigned: {
            one: 'En oppgave ble lagt på lista di',
            many: '{count} oppgaver ble lagt på lista di',
        },
        memberRoleChanged: {
            child: {
                one: '{name} har nå rollen Barn',
                many: '{name} har nå rollen Barn',
            },
            parent: {
                one: '{name} har nå rollen Forelder',
                many: '{name} har nå rollen Forelder',
            },
            administrator: {
                one: '{name} har nå rollen Administrator',
                many: '{name} har nå rollen Administrator',
            },
            unknown: {
                one: 'Rollen til {name} ble endret',
                many: 'Rollen til {name} ble endret',
            },
        },
        other: {
            one: 'Noe skjedde med {name}',
            many: '{count} ting skjedde med {name}',
        },
    },

    settings: {
        title: 'Hva huset forteller deg',
        subtitle:
            'Ingenting sendes noe sted. Dette er det som ligger og venter når du åpner innboksen.',
        /** Knappen på innboksen som åpner denne skjermen. Kortere enn `title` — se den engelske kommentaren. */
        open: 'Hva du hører om',

        preferences: {
            heading: 'Hva du hører om',
            /**
             * ⚠ Formulert etter `Inbox/Inbox.cs`, ikke etter designnotatet — se den engelske
             * kommentaren. En type som er skrudd av, forsvinner ut av innboksen og ut av merket.
             */
            hint: 'Skrur du av én, holdes den typen utenfor innboksen din. Ingenting slettes — huset har det uansett.',
            looking: 'Ser etter …',
            unanswered: 'Ingenting kom tilbake å velge mellom.',
            failed: 'Det gikk ikke gjennom. Prøv igjen om litt.',
            kind: {
                choreCompleted: {
                    label: 'En oppgave ble gjort',
                    description: 'Når noen i huset gjør ferdig en oppgave.',
                },
                rewardClaimed: {
                    label: 'Noen valgte seg noe',
                    description: 'Når noen bruker det de har tjent.',
                },
                /**
                 * ⚠ Skrevet om da oppgjør fikk en type. «Når pengene faktisk skiftet hender på
                 * kjøkkenet» beskrev bare halvparten av dem — et oppgjør som gikk i sparegrisen er
                 * et oppgjør der ingenting skiftet hender. Én bryter dekker begge måtene med vilje.
                 */
                rewardSettled: {
                    label: 'Et oppgjør ble skrevet ned',
                    description:
                        'Når en voksen skriver ned et oppgjør — penger i hånda, eller penger satt til side i sparegrisen eller på konto.',
                },
                memberJoined: {
                    label: 'Noen ble med i huset',
                    description: 'Når en ny person dukker opp på velgeren.',
                },
                memberSteppedBack: {
                    label: 'Noen trådte tilbake',
                    description: 'Når en person forlater de aktive flatene i huset.',
                },
                memberRejoined: {
                    label: 'Noen kom tilbake',
                    description:
                        'Når en person kommer tilbake til de aktive flatene i huset.',
                },
                memberRoleChanged: {
                    label: 'Rollen din ble endret',
                    description: 'Når husstanden endrer hva du får lov til å gjøre.',
                },
                taskAssigned: {
                    label: 'En oppgave ble lagt på lista di',
                    description:
                        'Når en oppgave i huset blir gitt eller flyttet til deg.',
                },
                other: {
                    label: 'Alt annet',
                    description:
                        'Alt huset lærer seg å si som denne skjermen ikke har møtt ennå.',
                },
            },
        },

        quietHours: {
            heading: 'Når huset får være i fred',
            hint: 'Ett vindu for hele huset, likt for alle.',
            from: 'Stille fra',
            until: 'Stille til',
            window: 'Stille fra {from} til {until}.',
            overnight: 'Vinduet går over midnatt.',
            save: 'Lagre',
            saving: 'Lagrer …',
            saved: 'Lagret.',
            readOnly: 'Det er en voksen som bestemmer dette.',
            looking: 'Ser etter …',
            unanswered: 'Huset har ikke sagt når det vil være i fred.',
            failed: 'Det gikk ikke gjennom. Prøv igjen om litt.',
        },
    },
} as const;

export default notifications;
