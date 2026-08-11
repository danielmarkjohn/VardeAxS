import { PeriodKind } from '../../../PeriodKind';
import type { DeclaredPeriodLike } from '../../periodsPanelState';

/** The day every spec below is read against. Mid-påske 2026. */
export const today = { year: 2026, month: 4, day: 2 };

/** A day, in the shape a `DateOnly` deserializes into. */
export const on = (year: number, month: number, day: number) => ({ year, month, day });

/**
 * A declared period with everything filled in, so a spec states only the field it is about.
 *
 * A plain object rather than a constructed `DeclaredPeriod`: the read model is data-only, so an
 * object literal satisfies it structurally, and building one by hand keeps the specs free of the
 * decorator metadata the deserializer needs and nothing else does.
 */
export const aPeriod = (overrides: Partial<DeclaredPeriodLike> = {}): DeclaredPeriodLike => ({
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Påske',
    kind: PeriodKind.ferie,
    from: on(2026, 3, 30),
    until: on(2026, 4, 6),
    ...overrides,
});
