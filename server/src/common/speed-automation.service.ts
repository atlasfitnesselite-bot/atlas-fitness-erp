import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
  Optional,
} from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { ApiCacheService } from './api-cache.service';
import { PermissionsGuard } from '../rbac/guards/permissions.guard';
import { AnalyticsService } from '../analytics/analytics.service';
import { SettingsService } from '../settings/settings.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { MembersService } from '../members/members.service';

@Injectable()
export class SpeedAutomationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SpeedAutomationService.name);
  private startupTimer: NodeJS.Timeout | null = null;
  private inFlightWarm: Promise<Record<string, any>> | null = null;
  private lastWarmAt = 0;
  private lastPurgeAt: string | null = null;
  private lastPurgedEntries = 0;
  private totalWarmRuns = 0;

  constructor(
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly apiCache?: ApiCacheService,
    @Optional() private readonly analyticsService?: AnalyticsService,
    @Optional() private readonly settingsService?: SettingsService,
    @Optional() private readonly subscriptionsService?: SubscriptionsService,
    @Optional() private readonly membersService?: MembersService,
  ) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test') return;
    // Pre-warm critical caches shortly after server startup without blocking boot
    this.startupTimer = setTimeout(() => {
      this.warmHotCaches(false).catch(() => {});
    }, 5000);
    if (typeof this.startupTimer.unref === 'function') {
      this.startupTimer.unref();
    }
  }

  onModuleDestroy(): void {
    if (this.startupTimer) {
      clearTimeout(this.startupTimer);
      this.startupTimer = null;
    }
  }

  /**
   * Automatic every-2-minute maintenance:
   * 1) Purges expired server & permission cache entries cleanly.
   * 2) Keeps DB warm and refreshes stale critical caches in the background.
   */
  @Cron('*/2 * * * *')
  async handleScheduledMaintenance(): Promise<void> {
    if (process.env.NODE_ENV === 'test') return;
    this.purgeExpiredCaches();
    await this.warmHotCaches(false).catch((err) => {
      this.logger.warn(`Background cache warm skipped: ${err?.message || err}`);
    });
  }

  purgeExpiredCaches(): { httpPurged: number; permissionPurged: number } {
    const httpPurged = this.apiCache ? this.apiCache.purgeExpired() : 0;
    const permissionPurged = PermissionsGuard.purgeExpired();
    this.lastPurgedEntries = httpPurged + permissionPurged;
    this.lastPurgeAt = new Date().toISOString();
    return { httpPurged, permissionPurged };
  }

  async warmHotCaches(force = false): Promise<Record<string, any>> {
    if (this.inFlightWarm) {
      return this.inFlightWarm;
    }
    const now = Date.now();
    if (!force && this.lastWarmAt > 0 && now - this.lastWarmAt < 20_000) {
      return { skipped: true, reason: 'cooldown', lastWarmAt: this.lastWarmAt };
    }

    this.inFlightWarm = this.runWarmup(force)
      .then((res) => {
        this.lastWarmAt = Date.now();
        this.totalWarmRuns += 1;
        return res;
      })
      .finally(() => {
        this.inFlightWarm = null;
      });

    return this.inFlightWarm;
  }

  private async runWarmup(force: boolean): Promise<Record<string, any>> {
    const warmed: string[] = [];

    if (this.prisma) {
      try {
        await this.prisma.$queryRaw`SELECT 1`;
      } catch {
        // Keep trying sub-steps safely; Neon may wake on retry
      }
    }

    const needWarm = (key: string, minRemainingMs = 45_000): boolean => {
      if (force || !this.apiCache) return true;
      return this.apiCache.getRemainingTtlMs(key) < minRemainingMs;
    };

    const tasks: Array<Promise<void>> = [];

    if (this.settingsService && needWarm('org::/api/settings/company', 60_000)) {
      tasks.push(
        this.settingsService
          .getCompanySettings()
          .then((data) => {
            this.apiCache?.set(
              'org::/api/settings/company',
              data,
              180_000,
              ['settings'],
            );
            warmed.push('settings');
          })
          .catch(() => {}),
      );
    }

    if (
      this.subscriptionsService &&
      needWarm('org::/api/subscriptions/plans', 60_000)
    ) {
      tasks.push(
        this.subscriptionsService
          .getPlans()
          .then((data) => {
            this.apiCache?.set(
              'org::/api/subscriptions/plans',
              data,
              180_000,
              ['subscriptions'],
            );
            warmed.push('plans');
          })
          .catch(() => {}),
      );
    }

    if (
      this.analyticsService &&
      needWarm('org::/api/analytics/dashboard', 45_000)
    ) {
      tasks.push(
        this.analyticsService
          .getDashboardStats()
          .then((data) => {
            this.apiCache?.set(
              'org::/api/analytics/dashboard',
              data,
              120_000,
              ['analytics'],
            );
            warmed.push('dashboard');
          })
          .catch(() => {}),
      );
    }

    const defaultMembersKey =
      'org::/api/members?page=1&limit=50&sortBy=memberId&sortOrder=asc';
    if (this.membersService && needWarm(defaultMembersKey, 35_000)) {
      tasks.push(
        this.membersService
          .findAll({
            page: '1',
            limit: '50',
            sortBy: 'memberId',
            sortOrder: 'asc',
          })
          .then((data) => {
            this.apiCache?.set(defaultMembersKey, data, 90_000, ['members']);
            warmed.push('members');
          })
          .catch(() => {}),
      );
    }

    await Promise.all(tasks);
    return {
      warmed,
      warmedAt: new Date().toISOString(),
    };
  }

  async getHealthStatus() {
    this.purgeExpiredCaches();
    let dbConnected = true;
    let dbLatencyMs: number | null = null;

    if (this.prisma) {
      const start = Date.now();
      try {
        await this.prisma.$queryRaw`SELECT 1`;
        dbLatencyMs = Date.now() - start;
      } catch {
        dbConnected = false;
        dbLatencyMs = Date.now() - start;
      }
    }

    return {
      status: dbConnected ? 'ok' : 'degraded',
      db: dbConnected ? 'connected' : 'unreachable',
      dbLatencyMs,
      cache: {
        ...(this.apiCache ? this.apiCache.getStats() : { entries: 0 }),
        permissionsEntries: PermissionsGuard.getCacheSize(),
      },
      automation: {
        lastPurgeAt: this.lastPurgeAt,
        lastPurgedEntries: this.lastPurgedEntries,
        lastWarmAt: this.lastWarmAt
          ? new Date(this.lastWarmAt).toISOString()
          : null,
        totalWarmRuns: this.totalWarmRuns,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async clearAndRewarm() {
    this.apiCache?.clearAll();
    PermissionsGuard.clearCache();
    const warmup = await this.warmHotCaches(true);
    const status = await this.getHealthStatus();
    return {
      cleared: true,
      warmup,
      ...status,
    };
  }
}
