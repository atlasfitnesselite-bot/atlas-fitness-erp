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
import { BillingService } from '../billing/billing.service';
import { EmployeesService } from '../employees/employees.service';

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
    @Optional() private readonly billingService?: BillingService,
    @Optional() private readonly employeesService?: EmployeesService,
  ) {}

  onModuleInit(): void {
    // Intentionally do NOT bulk-preload full tables on boot so Neon DB egress stays minimal
    // and compute can scale to zero when idle. Caches populate lazily on real requests.
  }

  onModuleDestroy(): void {
    if (this.startupTimer) {
      clearTimeout(this.startupTimer);
      this.startupTimer = null;
    }
  }

  /**
   * Automatic every-10-minute in-memory maintenance:
   * Purges expired server & permission cache entries cleanly with ZERO database egress.
   * (Previously ran full-table DB warmups every 2 min, which exhausted Neon's 5 GB/mo transfer quota.)
   */
  @Cron('*/10 * * * *')
  async handleScheduledMaintenance(): Promise<void> {
    if (process.env.NODE_ENV === 'test') return;
    this.purgeExpiredCaches();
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

    const batch1: Array<Promise<void>> = [];

    if (this.settingsService && needWarm('org::/api/settings/company', 60_000)) {
      batch1.push(
        this.settingsService
          .getCompanySettings()
          .then((data) => {
            this.apiCache?.set('org::/api/settings/company', data, 180_000, ['settings']);
            warmed.push('settings');
          })
          .catch(() => {}),
      );
    }

    if (this.subscriptionsService && needWarm('org::/api/subscriptions/plans', 60_000)) {
      batch1.push(
        this.subscriptionsService
          .getPlans()
          .then((data) => {
            this.apiCache?.set('org::/api/subscriptions/plans', data, 180_000, ['subscriptions']);
            warmed.push('plans');
          })
          .catch(() => {}),
      );
    }

    if (this.analyticsService && needWarm('org::/api/analytics/dashboard', 45_000)) {
      batch1.push(
        this.analyticsService
          .getDashboardStats()
          .then((data) => {
            this.apiCache?.set('org::/api/analytics/dashboard', data, 150_000, ['analytics']);
            warmed.push('dashboard');
          })
          .catch(() => {}),
      );
    }

    await Promise.all(batch1);

    const batch2: Array<Promise<void>> = [];

    // Note: intentionally skip photo-bearing /api/members?limit=50 warmup to prevent large DB egress.

    if (this.membersService && needWarm('org::/api/members?limit=all', 45_000)) {
      batch2.push(
        this.membersService
          .findAll({ limit: 'all' })
          .then((data) => {
            this.apiCache?.set('org::/api/members?limit=all', data, 150_000, ['members']);
            warmed.push('members:all');
          })
          .catch(() => {}),
      );
    }

    if (this.billingService && needWarm('org::/api/billing/invoices', 45_000)) {
      batch2.push(
        this.billingService
          .getInvoices()
          .then((data) => {
            this.apiCache?.set('org::/api/billing/invoices', data, 150_000, ['billing']);
            warmed.push('invoices');
          })
          .catch(() => {}),
      );
    }

    await Promise.all(batch2);

    const batch3: Array<Promise<void>> = [];

    if (this.subscriptionsService && needWarm('org::/api/subscriptions', 45_000)) {
      batch3.push(
        this.subscriptionsService
          .getSubscriptions()
          .then((data) => {
            this.apiCache?.set('org::/api/subscriptions', data, 150_000, ['subscriptions']);
            warmed.push('subscriptions');
          })
          .catch(() => {}),
      );
    }

    if (this.employeesService && needWarm('org::/api/employees?limit=all&compact=true', 45_000)) {
      batch3.push(
        this.employeesService
          .getEmployees({ limit: 'all', compact: 'true' } as any)
          .then((data) => {
            this.apiCache?.set('org::/api/employees?limit=all&compact=true', data, 150_000, ['employees']);
            warmed.push('employees:compact');
          })
          .catch(() => {}),
      );
    }

    await Promise.all(batch3);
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
      costGuard: {
        mode: 'low-egress',
        autoWarmCron: false,
        keepAliveEnabled: process.env.ENABLE_DB_KEEPALIVE === 'true',
        oldDbSyncEnabled: process.env.ENABLE_OLD_DB_SYNC === 'true',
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
