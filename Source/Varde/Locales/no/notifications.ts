/*
 * Hva huset har fått beskjed om, og hva det vil høre om.
 *
 * Innboksen ligger på `/house/inbox`, fordi det å få vite hva som har skjedd ikke er administrasjon
 * — et barn som hører at oppgaven ble gjort opp, er varselet som virker. Å bestemme hva som sendes
 * er administrasjon, så innstillingene ligger på `/parent/settings`.
 *
 * Merket med antall uleste hører ikke hjemme her: det tegnes av `HouseShell` og ligger sammen med
 * resten av skjermflatens tekster i `app.house.nav`.
 */
const notifications = {
    nav: {
        inbox: 'Innboks',
        settings: 'Varsler',
    },
} as const;

export default notifications;
