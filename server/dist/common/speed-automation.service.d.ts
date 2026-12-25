import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApiCacheService } from './api-cache.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { SettingsService } from '../settings/settings.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { MembersService } from '../members/members.service';
import { BillingService } from '../billing/billing.service';
import { EmployeesService } from '../employees/employees.service';
export declare class SpeedAutomationService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma?;
    private readonly apiCache?;
    private readonly analyticsService?;
    private readonly settingsService?;
    private readonly subscriptionsService?;
    private readonly membersService?;
    private readonly billingService?;
    private readonly employeesService?;
    private readonly logger;
    private startupTimer;
    private inFlightWarm;
    private lastWarmAt;
    private lastPurgeAt;
    private lastPurgedEntries;
    private totalWarmRuns;
    constructor(prisma?: PrismaService | undefined, apiCache?: ApiCacheService | undefined, analyticsService?: AnalyticsService | undefined, settingsService?: SettingsService | undefined, subscriptionsService?: SubscriptionsService | undefined, membersService?: MembersService | undefined, billingService?: BillingService | undefined, employeesService?: EmployeesService | undefined);
    onModuleInit(): void;
    onModuleDestroy(): void;
    handleScheduledMaintenance(): Promise<void>;
    purgeExpiredCaches(): {
        httpPurged: number;
        permissionPurged: number;
    };
    warmHotCaches(force?: boolean): Promise<Record<string, any>>;
    private runWarmup;
    getHealthStatus(): Promise<{
        status: string;
        db: string;
        dbLatencyMs: number | null;
        cache: {
            permissionsEntries: number;
            entries: number;
            maxEntries: number;
            inFlight: number;
            version: number;
        } | {
            permissionsEntries: number;
            entries: number;
        };
        automation: {
            lastPurgeAt: string | null;
            lastPurgedEntries: number;
            lastWarmAt: string | null;
            totalWarmRuns: number;
        };
        costGuard: {
            mode: string;
            autoWarmCron: boolean;
            keepAliveEnabled: boolean;
            oldDbSyncEnabled: boolean;
        };
        timestamp: string;
    }>;
    clearAndRewarm(): Promise<{
        status: string;
        db: string;
        dbLatencyMs: number | null;
        cache: {
            permissionsEntries: number;
            entries: number;
            maxEntries: number;
            inFlight: number;
            version: number;
        } | {
            permissionsEntries: number;
            entries: number;
        };
        automation: {
            lastPurgeAt: string | null;
            lastPurgedEntries: number;
            lastWarmAt: string | null;
            totalWarmRuns: number;
        };
        costGuard: {
            mode: string;
            autoWarmCron: boolean;
            keepAliveEnabled: boolean;
            oldDbSyncEnabled: boolean;
        };
        timestamp: string;
        cleared: boolean;
        warmup: Record<string, any>;
    }>;
}
