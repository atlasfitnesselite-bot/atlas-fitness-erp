import { ApiCacheService } from './api-cache.service';

describe('ApiCacheService - Response Cache & Mutation Invalidation', () => {
  let cache: ApiCacheService;

  beforeEach(() => {
    cache = new ApiCacheService();
  });

  it('skips caching auth, kiosk, chat, notifications, and file download endpoints', () => {
    expect(cache.getTtlMs('/api/auth/login')).toBe(0);
    expect(cache.getTtlMs('/api/kiosk/checkin')).toBe(0);
    expect(cache.getTtlMs('/api/chat/rooms')).toBe(0);
    expect(cache.getTtlMs('/api/notifications')).toBe(0);
    expect(cache.getTtlMs('/api/billing/invoices/123/download')).toBe(0);
    expect(cache.getTtlMs('/api/reports/auditor/export/pdf')).toBe(0);
    expect(cache.getTtlMs('/api/subscriptions/plans')).toBe(120_000);
    expect(cache.getTtlMs('/api/members?page=1&limit=50')).toBe(45_000);
    expect(cache.getTtlMs('/api/analytics/dashboard')).toBe(30_000);
  });

  it('stores and retrieves cached responses within TTL and expires past TTL', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-05T10:00:00Z'));

    cache.set('u1::/api/members?page=1', { data: ['m1'] }, 5_000, ['members']);
    expect(cache.get('u1::/api/members?page=1')).toEqual({ data: ['m1'] });

    jest.advanceTimersByTime(5_001);
    expect(cache.get('u1::/api/members?page=1')).toBeUndefined();
    jest.useRealTimers();
  });

  it('invalidates coupled resource caches across all users on mutation', () => {
    cache.set('u1::/api/members?page=1', { data: ['m1'] }, 60_000, ['members']);
    cache.set('u2::/api/billing/invoices', [{ id: 'inv-1' }], 60_000, ['billing']);
    cache.set('u1::/api/analytics/dashboard', { total: 10 }, 60_000, ['analytics']);
    cache.set('u1::/api/departments', [{ id: 'd1' }], 60_000, ['departments']);

    const vBefore = cache.getVersion();
    cache.invalidateForMutation('/api/billing/invoices/inv-1/pay');

    expect(cache.getVersion()).toBeGreaterThan(vBefore);
    expect(cache.get('u1::/api/members?page=1')).toBeUndefined();
    expect(cache.get('u2::/api/billing/invoices')).toBeUndefined();
    expect(cache.get('u1::/api/analytics/dashboard')).toBeUndefined();
    expect(cache.get('u1::/api/departments')).toEqual([{ id: 'd1' }]);
  });
});
