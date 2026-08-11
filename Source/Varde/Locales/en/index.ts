// The English tree. This is the source language and the SHAPE every other locale is checked
// against — `Strings.ts` derives its `Strings` type from `typeof en`, so a key added here is a
// compile error in `no/` until it is translated.
//
// Adding a module: create `en/<module>.ts` and `no/<module>.ts`, then add the import and the entry
// here and in `no/index.ts`. `Strings.ts` needs no change. The modules mirror the backend slice
// layout — `Common`, `Household`, `Chores`, `Rewards`, `Progression`, `Identity` — plus `app` for
// the shell, so a string is looked for where its feature lives.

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

const en = {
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

export default en;
