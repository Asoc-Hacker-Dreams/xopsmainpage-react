import { describe, it, expect } from 'vitest';
import { cityEvents, isUpcomingEdition } from './cityEvents';

const BEFORE_DUBAI_2026 = new Date('2026-11-01').getTime();
const AFTER_DUBAI_2026 = new Date('2026-12-02').getTime();

describe('isUpcomingEdition', () => {
  it('Dubai 2026 está marcada como celebrada y no cuenta como próxima, ni antes de su fecha', () => {
    expect(cityEvents.dubai.status).toBe('held');
    expect(isUpcomingEdition(cityEvents.dubai, BEFORE_DUBAI_2026)).toBe(false);
    expect(isUpcomingEdition(cityEvents.dubai, AFTER_DUBAI_2026)).toBe(false);
  });

  it('Madrid aplazada no cuenta como próxima aunque su fecha antigua sea futura', () => {
    expect(isUpcomingEdition(cityEvents.madrid, BEFORE_DUBAI_2026 - 86400000 * 365)).toBe(false);
  });

  it('una edición sin estado y con fecha futura sí es próxima', () => {
    expect(isUpcomingEdition({ startDate: '2027-11-29' }, AFTER_DUBAI_2026)).toBe(true);
  });

  it('una edición sin estado cuya fecha ya pasó no es próxima', () => {
    expect(isUpcomingEdition({ startDate: '2026-11-30' }, AFTER_DUBAI_2026)).toBe(false);
  });

  it('sin startDate o sin edición devuelve false', () => {
    expect(isUpcomingEdition({})).toBe(false);
    expect(isUpcomingEdition(undefined)).toBe(false);
  });

  it('se puede pasar directamente a Array.filter sin que el índice se use como "now"', () => {
    const upcoming = [{ startDate: '2999-01-01' }, { startDate: '2000-01-01' }].filter((c) => isUpcomingEdition(c));
    expect(upcoming).toHaveLength(1);
  });
});
