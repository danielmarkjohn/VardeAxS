// Det norske treet (bokmål). Formen er styrt av `en/` — `Strings.ts` sjekker dette treet mot
// `Translation<typeof en>`, så en nøkkel som mangler eller er feilstavet her er en kompileringsfeil,
// ikke en tom flate på veggnettbrettet.
//
// The Norwegian tree (Bokmål). Its shape is dictated by `en/`: `Strings.ts` checks it against
// `Translation<typeof en>`, so a key that is missing or misspelled here is a compile error rather
// than a blank space on the wall tablet.

import app from './app';
import calendar from './calendar';
import chores from './chores';
import common from './common';
import household from './household';
import identity from './identity';
import kitchen from './kitchen';
import notifications from './notifications';
import parent from './parent';
import planning from './planning';
import progression from './progression';
import rewards from './rewards';
import routines from './routines';
import upkeep from './upkeep';

const no = {
    app,
    common,
    household,
    identity,
    chores,
    rewards,
    progression,
    parent,
    calendar,
    kitchen,
    planning,
    routines,
    notifications,
    upkeep,
} as const;

export default no;
