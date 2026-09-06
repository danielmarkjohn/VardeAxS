/*
 * Foreldre- og administratorflatene. Se den engelske kommentaren for hvorfor disse strengene ligger
 * i sin egen modul: registeret er et annet enn på barneflatene, og et uttrykk skrevet for en voksen
 * skal ikke kunne skli over på tavla til en sjuåring.
 *
 * `Plikt`/`Oppdrag` og `Penger`/`Opplevelse`/`Sparemål` gjentas ikke her — de bor i `chores.kind` og
 * `rewards.kind` og står uoversatt i begge trærne.
 */
const parent = {
    nav: {
        label: 'Foreldreskjermene',
        payouts: 'Utbetaling',
        chores: 'Oppgaver',
        rewards: 'Belønninger',
        household: 'Husstand',
        family: 'Familien',

        /*
         * De fire skriveflatene, tegnet etter de fem over. Se den engelske kommentaren for hvorfor
         * hver av dem har en motpart under `/house/*`, og hvorfor kalenderen med vilje mangler her.
         *
         * ⚠ `tasks` heter «Gjøremål» og ikke «Oppgaver»: det ordet er allerede `chores` rett over.
         */
        tasks: 'Gjøremål',
        kitchen: 'Middagsplan',
        routineplans: 'Rutineplaner',
        settings: 'Varsler',
    },

    gate: {
        signedOut: {
            title: 'Logg inn først',
            description: 'Disse skjermene er for foreldre. Logg inn for å åpne dem.',
        },
        notAllowed: {
            title: 'Ikke din skjerm',
            description: 'Spør en voksen — denne delen av appen er deres.',
        },
        administratorOnly: {
            title: 'Bare for administrator',
            description: 'Bare administratoren i husstanden kan endre hvem som bor her.',
        },
    },

    shared: {
        loading: 'Laster …',
        failed: 'Det lot seg ikke laste',
        retry: 'Prøv igjen',
        cancel: 'Avbryt',
        anyone: 'Hvem som helst',
        levelShort: 'N{level}',
        unlocksAt: 'Låses opp på nivå {level}',
        experienceSuffix: 'xp',
        unknownMember: 'Noen som har flyttet ut',
    },

    roles: {
        none: 'Ikke satt',
        child: 'Barn',
        parent: 'Forelder',
        administrator: 'Administrator',
    },

    payouts: {
        title: 'Utbetaling',
        subtitle: 'Hva husstanden skylder akkurat nå, lengst ventetid først.',
        /** Nøytral i formen. En kø er en liste over hva som skyldes, aldri en irettesettelse. */
        empty: {
            title: 'Ingenting utestående',
            description: 'Alt som er tjent, er gjort opp.',
        },
        totalOwed: 'Skyldig til sammen',
        owedTo: 'Skyldig til {name}',
        waitingSince: 'Venter siden {date}',
        choresOne: '1 oppgave',
        choresMany: '{count} oppgaver',
        showBreakdown: 'Vis hva dette består av',
        hideBreakdown: 'Skjul hva dette består av',
        breakdownHeading: 'Hva det består av',
        breakdownMissing:
            'Oppstillingen har ikke rukket å ta igjen — beløpet stemmer likevel.',
        /**
         * Bevisst nakent. Det sto «Gir fra deg», som forutsatte mynter; kontrollen ved siden av —
         * `rewards.payday.settledAs` — sier nå hvordan pengene ble gjort opp, så feltet sier bare hvor mye.
         */
        amountLabel: 'Beløp',
        amountHelp: 'Starter på hele beløpet. Gi mindre, så blir resten stående i køen.',
        /** Appen fører opp noe som allerede har skjedd i kjøkkenet, og ordet sier det. */
        handOver: 'Gitt fra hånd til hånd',
        settling: 'Fører opp …',
    },

    chores: {
        title: 'Oppgaver',
        subtitle: 'Alt husstanden forventer, også det som er lagt bort.',
        define: 'Ny oppgave',
        empty: {
            title: 'Ingen oppgaver ennå',
            description: 'Lag den første, så står den på tavla samme dag.',
        },
        columns: {
            chore: 'Oppgave',
            kind: 'Type',
            unlocksAt: 'Låses opp',
            pays: 'Gir i kroner',
            gives: 'Gir i xp',
            days: 'Dager',
            who: 'Hvem',
            actions: 'Handlinger',
        },
        retire: 'Legg bort',
        retireLabel: 'Legg bort {title}',
        retired: 'Lagt bort',
        /** Se den engelske kommentaren: knappen skifter ord når det finnes noe å endre. */
        describe: 'Beskriv',
        describeAgain: 'Endre beskrivelsen',
        describeLabel: 'Beskriv hvordan {title} går',
        describeAgainLabel: 'Endre hvordan {title} går',
        retiredNote:
            'Bortlagte oppgaver blir stående, så det er tydelig hvorfor de sluttet å dukke opp.',
        activeCount: '{count} på tavla',
        retiredCount: '{count} lagt bort',
        showRetired: 'Vis bortlagte',
        hideRetired: 'Skjul bortlagte',

        form: {
            title: 'Ny oppgave',
            titleField: {
                /** ⚠ «Hva gjelder den?», ikke «Hva heter den?» — se den engelske kommentaren. */
                label: 'Hva gjelder den?',
                placeholder: 'Oppvaskmaskinen',
                help: 'En ting, ikke en beskjed. «Oppvaskmaskinen», ikke «Tøm oppvaskmaskinen». Hold den kort — den skal få plass på et kort.',
            },
            kindField: {
                label: 'Hva slags oppgave er det?',
                /** Skillet hele pengemodellen hviler på, sagt der valget tas. */
                help: 'En Plikt gir erfaring og aldri penger. Et Oppdrag gir begge deler.',
            },
            unlocksAtField: {
                label: 'Hvilket nivå låser den opp på?',
                help: 'Den dukker opp på tavla til den som har nådd dette nivået. Nivå 1 betyr at alle ser den fra start.',
            },
            rewardField: {
                label: 'Hva gir den i kroner?',
                help: 'Opptil {max} kr.',
                /** Erstatter hjelpeteksten i samme øyeblikk Plikt velges. */
                pliktHelp:
                    'En Plikt gir ingen penger. Det er nettopp det som gjør den til en plikt.',
            },
            experienceField: {
                label: 'Hva gir den i erfaring?',
                help: 'Erfaring. Alle oppgaver gir litt, uansett type.',
            },
            scheduleField: {
                label: 'Hvilke dager?',
            },
            assignedToField: {
                label: 'Hvem er den til?',
                placeholder: 'Hvem som helst',
            },
            sharedWorkField: {
                /**
                 * Stilt som husets eget spørsmål — *hvor mange av disse finnes det?* — og ikke i
                 * modellens ord. Den står ved siden av hvem-feltet fordi det er der en voksen
                 * allerede avgjør hvem arbeidet tilhører, og det er et annet spørsmål: at en oppgave
                 * er åpen for alle sier ingenting om det finnes én bil eller én seng hver.
                 */
                label: 'Hvor mange av disse finnes det?',
                each: 'Én hver',
                once: 'Én jobb for huset',
                help: 'Én hver: alle gjør sin egen, og alle tjener på den. Én jobb for huset: den som kommer først gjør den, og da er den ferdig for i dag.',
            },
        },

        /**
         * Beskrivelsesskjemaet — hvor jobben starter, rekkefølgen, hvordan ferdig ser ut, og hvorfor.
         *
         * ⚠ Se den engelske kommentaren: de tre setningene som sier at alt er valgfritt, at stegene
         * aldri kreves, og hvilken form en grunn ikke skal ha, er like mye funksjonen som feltene er.
         */
        describeForm: {
            title: 'Slik går denne oppgaven',
            subtitle: '{title}',
            intro: 'Alt sammen er valgfritt. En oppgave uten noe av det virker akkurat som før.',
            firstMoveField: {
                label: 'Hvor starter den?',
                placeholder: 'åpne luka',
                help: 'Ett fysisk grep, mindre enn du tror. Kortet setter «Først:» foran det. Ikke steg én — «ta fram støvsugeren» er ikke å støvsuge.',
            },
            stepsField: {
                label: 'Hvilken rekkefølge går den i?',
                help: 'Høyst {max}, og de fleste oppgaver trenger ingen. Stegene er der for de dagene noen vil ha dem: en oppgave kan alltid hukes av som gjort med alle stegene urørt.',
                placeholder: 'Ett steg',
                removeLabel: 'Fjern steg {number}',
                full: 'Det var det femte. En oppgave som trenger mer enn {max} er egentlig to oppgaver.',
            },
            doneLooksLikeField: {
                label: 'Hvordan ser ferdig ut?',
                placeholder: 'ingen tallerkener på benken',
                help: 'Den ferdige tilstanden, beskrevet. Ingen blir målt mot den — det finnes ingen karakter noe sted i denne appen — og det er nettopp derfor det er trygt å være presis.',
            },
            whyItMattersField: {
                label: 'Hvorfor finnes den?',
                placeholder: 'Så vi kan spise sammen ved bordet',
                help: 'En grunn som handler om huset, ikke om den som gjør jobben. «Så vi kan spise sammen ved bordet», aldri «fordi du må lære å ta ansvar».',
            },
            preview: {
                label: 'Slik ser det ut på tavla',
            },
        },
    },

    /*
     * Hva den publiserte tavla kan betale på en uke — se den engelske kommentaren for hele
     * begrunnelsen. Kort: hvert ord her handler om TAVLA og ingenting om en person, og tallet er et
     * tak og ikke et budsjett. Derfor «opptil» overalt.
     */
    ceiling: {
        title: 'Hva denne tavla kan betale',
        aWeek: 'i uka, på det meste',
        howItIsCounted:
            'Hvert Oppdrag, på hver dag det er ventet, for alle som kan ta det.',
        whenUnlocked: 'Opptil {amount} kr i uka når alt her er låst opp.',
        lockedOne: 'Ett Oppdrag til venter lenger opp på stigen.',
        lockedMany: '{count} Oppdrag til venter lenger opp på stigen.',
        nothing: 'Ingenting på denne tavla gir penger ennå.',
    },

    rewards: {
        title: 'Belønninger',
        subtitle: 'Hva det som tjenes kan brukes på, også det som er trukket tilbake.',
        offer: 'Ny belønning',
        empty: {
            title: 'Ingenting i katalogen',
            description:
                'Legg inn noe, så dukker det opp for alle som har nivået til det.',
        },
        columns: {
            reward: 'Belønning',
            kind: 'Type',
            price: 'Pris',
            unlocksAt: 'Låses opp',
            who: 'Hvem',
            actions: 'Handlinger',
        },
        withdraw: 'Trekk tilbake',
        withdrawLabel: 'Trekk tilbake {title}',
        withdrawn: 'Trukket tilbake',
        withdrawnNote:
            'Tilbaketrukne belønninger blir stående, fordi noen har dem i historikken sin.',
        availableCount: '{count} i katalogen',
        withdrawnCount: '{count} trukket tilbake',
        showWithdrawn: 'Vis tilbaketrukne',
        hideWithdrawn: 'Skjul tilbaketrukne',
        /** Penger er verdt det som skyldes, så priskolonnen står tom for den. */
        unpriced: 'Ingen pris',

        form: {
            title: 'Ny belønning',
            titleField: {
                label: 'Hva heter den?',
                placeholder: 'Filmkveld',
                help: 'Hold den kort — den skal få plass på et kort.',
            },
            kindField: {
                label: 'Hva slags belønning er det?',
                help: 'Penger er verdt det som skyldes. De to andre koster et fast beløp.',
            },
            priceField: {
                label: 'Hva koster den?',
                help: 'Det en må bruke for å hente den ut.',
                /** Erstatter hjelpeteksten, og feltet låses, når Penger velges. */
                cashHelp: 'Penger har ingen pris — den er verdt det som skyldes den uka.',
            },
            unlocksAtField: {
                label: 'Hvilket nivå låser den opp på?',
                help: 'Den dukker opp i utstillingen når en har nådd dette nivået.',
            },
            availableToField: {
                label: 'Hvem er den til?',
                placeholder: 'Hvem som helst',
            },
        },
    },

    household: {
        title: 'Husstand',
        subtitle: 'Hvem som bor her, og hva de får lov til.',
        addMember: 'Legg til medlem',
        empty: {
            title: 'Ingen her ennå',
            description:
                'Legg til det første medlemmet, så fyller innloggingsskjermen seg selv.',
        },
        columns: {
            member: 'Medlem',
            role: 'Rolle',
            colour: 'Farge',
            signInCode: 'Innloggingskode',
            status: 'Status',
            actions: 'Handlinger',
        },
        presence: {
            here: 'Her',
            steppedBack: 'Har trådt tilbake',
        },
        role: {
            change: 'Endre rolle',
            changeFor: 'Endre rollen til {name}',
            title: 'Rolle',
            field: 'Hva får hen lov til?',
            save: 'Lagre rollen',
            failed: 'Rollen ble ikke endret',
        },
        stepBack: {
            action: 'Tre tilbake',
            actionFor: 'Ta {name} bort fra de aktive flatene i huset',
            title: 'Tre tilbake',
            confirm: 'Ta hen bort fra de aktive flatene',
            explanation:
                'Hen forsvinner fra innloggingen, familieoversikten og valgene for dem som er her.',
            kept: 'Historikken og alt hen har til gode, blir stående urørt. Hen kan bli ønsket velkommen tilbake.',
            failed: 'Hen trådte ikke tilbake',
        },
        rejoin: {
            action: 'Ønsk velkommen tilbake',
            actionFor: 'Ønsk {name} velkommen tilbake til de aktive flatene i huset',
            failed: 'Hen kom ikke tilbake til husstanden',
        },

        /**
         * Om et medlem har en kode, og veien til å endre den.
         *
         * ⚠ Kolonna viser `RequiresPin` og ingenting annet — se den engelske kommentaren.
         */
        code: {
            has: 'Fire sifre',
            /** Ikke «ingen kode» — dette er en måte å logge inn på, ikke et hull. */
            none: 'Trykker på bildet sitt',
            change: 'Endre',
            changeFor: 'Endre innloggingskoden til {name}',

            sheet: {
                title: 'Innloggingskode',
                field: {
                    label: 'Firesifret kode',
                    placeholder: '••••',
                    help: 'Fire sifre, tastet inn på det store tastaturet ved innlogging.',
                },
                save: 'Lagre koden',
                /** En egen handling, ikke «tøm feltet og lagre» — se den engelske kommentaren. */
                remove: 'Fjern koden',
                removeHelp:
                    'Hen logger inn ved å trykke på sitt eget bilde, helt uten kode.',
                failed: 'Det ble ikke lagret',
            },
        },
        administratorNote:
            'Det må være minst én administrator som er her, og navnene må være unike — to som heter Emily gjør innloggingsskjermen tvetydig akkurat der den ikke kan være det.',
        memberCount: '{count} medlemmer',

        form: {
            title: 'Nytt medlem',
            nameField: {
                label: 'Hva heter hen?',
                placeholder: 'Emily',
                help: 'Det alle i huset kaller hen.',
            },
            avatarField: {
                label: 'Velg et bilde',
                help: 'Dette er bildet hen trykker på for å logge inn, så velg noe hen kan sette navn på.',
            },
            roleField: {
                label: 'Hva får hen lov til?',
            },
            pinField: {
                label: 'Firesifret PIN',
                placeholder: '••••',
                help: 'Fire sifre, tastet inn på det store tastaturet ved innlogging. La den stå tom for et barn som logger inn ved å trykke på sitt eget bilde. En forelder eller administrator trenger en.',
            },
        },
    },

    family: {
        title: 'Familien',
        subtitle: 'Hvor alle står, sortert på rolle og navn.',
        /*
         * Bærende, ikke en forbeholdssetning. D-3 i produktbeslutningene: ingen toppliste, ingenting
         * som kan gå ned. Rekkefølgen er serverens (rolle, så navn), og det finnes med vilje ingen
         * sorteringsknapp — automatisert sammenlikning av søsken er nettopp skaden denne skjermen
         * ikke skal påføre.
         */
        notARanking:
            'Ingen toppliste. Ingen ligger foran noen, og lista sorterer seg aldri om selv.',
        empty: {
            title: 'Ingen her ennå',
            description: 'Legg noen til i husstanden, så dukker de opp her.',
        },
        retainedHistory: {
            title: 'Pengehistorikk for dem som er borte',
            description:
                'Å tre tilbake tar noen ut av familieoversikten, aldri ut av historikken husstanden fortsatt skylder dem.',
        },
        experience: 'Erfaring',
        streak: 'Rekke',
        /*
         * ⚠ Her står det med vilje ingenting for et medlem som har slått av nivåer eller rekke, og
         * det skal ikke legges inn igjen — se den engelske kommentaren. Kortet viser navnet og
         * ansiktet, og ingenting trer i stedet for det som er borte.
         */
        waiting: 'Venter på utbetaling',
        doneToday: 'Gjort i dag',
        choresOne: '1 oppgave',
        choresMany: '{count} oppgaver',
    },
} as const;

export default parent;
