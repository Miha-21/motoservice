import { today } from './dates';

describe('today', () => {
  it('upošteva slovenski čas pozimi in poleti', () => {
    expect(today(new Date('2026-12-26T22:59:00Z'))).toBe('2026-12-26');
    expect(today(new Date('2026-12-26T23:00:00Z'))).toBe('2026-12-27');
    expect(today(new Date('2026-07-01T22:00:00Z'))).toBe('2026-07-02');
  });
});
