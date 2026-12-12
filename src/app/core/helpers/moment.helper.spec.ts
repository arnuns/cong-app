import { MomentHelper } from './moment.helper';

describe('MomentHelper', () => {
  it('uses Bangkok midnight for payroll date boundaries', () => {
    const helper = new MomentHelper();
    expect(helper.formatISO8601('2026-01-31T16:59:59Z', true)).toBe('2026-01-31T23:59:59+07:00');
    expect(helper.formatISO8601('2026-01-31T17:00:00Z')).toBe('2026-02-01T00:00:00+07:00');
    expect(helper.formatDate('2026-01-31T17:00:00Z')).toBe('2026-02-01 23:59:59');
  });
});
