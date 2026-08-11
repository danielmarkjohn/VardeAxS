import { EmptyState, type EmptyStateSize } from 'Components';
import strings from 'Strings';

import { InForce } from './Today';
import { bannerFor, type PeriodBanner as Banner, type PeriodSurface } from './periodBannerState';

/**
 * What the household has announced about today, resolved for one screen.
 *
 * ⚠ **A hook rather than a prop, and the reason is ownership rather than taste.** The two screens
 * that need this — the chore board and the routine runner — belong to `Chores` and `Routines`, and
 * a period belongs to neither: it is a fact about *days*, which is why no read model changed to make
 * the feature work. Threading it through both pages would put the same four lines in two slices that
 * have no other reason to know periods exist, and the copy that goes stale is the one whose screen
 * is looked at less.
 *
 * ⚠ **Call it once per page.** Two consumers of one generated query class on the same page leave one
 * of them holding the query's default value, and which one loses is not ours to choose — see
 * `react.md`. The default here is an empty object, so the loser silently draws no banner at all,
 * which is indistinguishable from an ordinary day.
 *
 * ⚠ **Never mount this on a surface reachable before signing in.** Today that is one screen — the
 * member picker — and a banner there would tell anybody who walks up to the kitchen tablet, or loads
 * the page off the LAN, that the house is empty and on which dates. It is the only thing this
 * application can disclose that is a physical risk rather than a privacy one. `App.tsx` renders no
 * route at all while `status === 'anonymous'`, so both current callers sit behind a signed-in member,
 * and `PeriodToday.InForce` carries `[Roles]` so an anonymous fetch is refused rather than answered
 * — but neither of those is a reason to try. If a resting or ambient screen ever wants a period on
 * it, that is the owner's decision, and the shape it would need is the household's own word without
 * the kind: «Hytta» tells a stranger nothing, *Borte* is an announcement.
 *
 * @param surface Which screen is asking.
 * @returns The banner to draw, or nothing when this screen has nothing to explain.
 */
export const usePeriodBanner = (surface: PeriodSurface): Banner | undefined => {
    const [period] = InForce.use();
    return bannerFor(period.data, surface);
};

/** Props for {@link PeriodBanner}. */
export interface PeriodBannerProps {
    /** The banner to draw, from {@link usePeriodBanner}. */
    banner: Banner;
    /** Which screen it is on, which decides the sentence. */
    surface: PeriodSurface;
    /** Density. `'lg'` where it stands in for the whole screen, `'sm'` where it sits over content. */
    size?: EmptyStateSize;
}

/**
 * The reason a screen looks different today.
 *
 * ⚠ **The heading is the household's own word, verbatim, in both languages.** «Påske», «Hytta»,
 * «Besteforeldrene» — never the kind, and never a translation of it. It is the word written on the
 * actual board, the same reason `Plikt` and `Oppdrag` are not translated, and it is the whole of what
 * makes an empty board legible to a seven-year-old: she recognises the family's word for the week
 * she is living in. The sentence underneath is what is localized.
 *
 * Built on `EmptyState` deliberately. On the board and on an emptied routine day this **is** the
 * empty state — a screen with nothing on it and no explanation reads as a broken screen, and having
 * two of them stacked would be worse than either. The callers draw this one instead of their own.
 */
export const PeriodBanner = ({ banner, surface, size = 'md' }: PeriodBannerProps) => {
    const p = strings.household.periods.banner;

    const description =
        banner.kind === 'away'
            ? surface === 'board'
                ? p.away.board
                : p.away.routines
            : p.holiday.routines;

    return (
        <EmptyState
            // Away is a place; a holiday at home is a week. Neither is a warning, so neither is an
            // alert icon — nothing here has gone wrong.
            icon={banner.kind === 'away' ? 'map-pin' : 'sun'}
            title={banner.name}
            description={description}
            size={size}
        />
    );
};
