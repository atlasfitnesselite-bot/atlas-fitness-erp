import { SpeedAutomationService } from './speed-automation.service';
import { ApiCacheService } from './api-cache.service';
import { PermissionsGuard } from '../rbac/guards/permissions.guard';

describe('SpeedAutomationService - Scheduled Purge & Cache Pre-Warming', () => {
  afterEach(() => {
    PermissionsGuard.clearCache();
    jest.useRealTimers();
  });

  it('purges expired HTTP cache and RBAC permission cache entries cleanly', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-05T10:00:00Z'));

    const apiCache = new ApiCacheService();
    apiCache.set('org::/api/members', { data: [] }, 1_000, ['members']);
    apiCache.set('org::/api/settings/company', { name: 'Atlas' }, 60_000, ['settings']);

    jest.advanceTimersByTime(1_500);
    const service = new SpeedAutomationService(undefined, apiCache);
    const res = service.purgeExpiredCaches();

    expect(res.httpPurged).toBe(1);
    expect(apiCache.get('org::/api/members')).toBeUndefined();
    expect(apiCache.get('org::/api/settings/company')).toEqual({ name: 'Atlas' });
  });

  it('pre-warms missing critical org caches and clears/rewarms on demand', async () => {
    const apiCache = new ApiCacheService();
    const prismaMock = { $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) } as any;
    const analyticsMock = { getDashboardStats: jest.fn().mockResolvedValue({ totalActiveMembers: 163 }) } as any;
    const settingsMock = { getCompanySettings: jest.fn().mockResolvedValue({ companyName: 'Atlas' }) } as any;
    const subscriptionsMock = { getPlans: jest.fn().mockResolvedValue([{ id: 'p1' }]) } as any;
    const membersMock = { findAll: jest.fn().mockResolvedValue({ data: [], meta: { total: 252 } }) } as any;

    const service = new SpeedAutomationService(
      prismaMock,
      apiCache,
      analyticsMock,
      settingsMock,
      subscriptionsMock,
      membersMock,
    );

    const warmRes = await service.warmHotCaches(false);
    expect(warmRes.warmed).toEqual(expect.arrayContaining(['settings', 'plans', 'dashboard', 'members']));
    expect(apiCache.get('org::/api/subscriptions/plans')).toEqual([{ id: 'p1' }]);

    // Cooldown prevents accidental stampede within 20s when force=false
    const skippedRes = await service.warmHotCaches(false);
    expect(skippedRes.skipped).toBe(true);

    // clearAndRewarm clears old cache and refreshes immediately with force=true
    apiCache.set('org::/api/custom', { x: 1 }, 60_000, ['custom']);
    const resetRes = await service.clearAndRewarm();
    expect(resetRes.cleared).toBe(true);
    expect(apiCache.get('org::/api/custom')).toBeUndefined();
    expect(resetRes.status).toBe('ok');
    expect(resetRes.cache.entries).toBeGreaterThanOrEqual(4);
  });
});
