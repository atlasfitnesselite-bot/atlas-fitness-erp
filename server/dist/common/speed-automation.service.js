"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var SpeedAutomationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpeedAutomationService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const prisma_service_1 = require("../prisma/prisma.service");
const api_cache_service_1 = require("./api-cache.service");
const permissions_guard_1 = require("../rbac/guards/permissions.guard");
const analytics_service_1 = require("../analytics/analytics.service");
const settings_service_1 = require("../settings/settings.service");
const subscriptions_service_1 = require("../subscriptions/subscriptions.service");
const members_service_1 = require("../members/members.service");
const billing_service_1 = require("../billing/billing.service");
const employees_service_1 = require("../employees/employees.service");
let SpeedAutomationService = SpeedAutomationService_1 = class SpeedAutomationService {
    prisma;
    apiCache;
    analyticsService;
    settingsService;
    subscriptionsService;
    membersService;
    billingService;
    employeesService;
    logger = new common_1.Logger(SpeedAutomationService_1.name);
    startupTimer = null;
    inFlightWarm = null;
    lastWarmAt = 0;
    lastPurgeAt = null;
    lastPurgedEntries = 0;
    totalWarmRuns = 0;
    constructor(prisma, apiCache, analyticsService, settingsService, subscriptionsService, membersService, billingService, employeesService) {
        this.prisma = prisma;
        this.apiCache = apiCache;
        this.analyticsService = analyticsService;
        this.settingsService = settingsService;
        this.subscriptionsService = subscriptionsService;
        this.membersService = membersService;
        this.billingService = billingService;
        this.employeesService = employeesService;
    }
    onModuleInit() {
        if (process.env.NODE_ENV === 'test')
            return;
        this.startupTimer = setTimeout(() => {
            this.warmHotCaches(false).catch(() => { });
        }, 300);
        if (typeof this.startupTimer.unref === 'function') {
            this.startupTimer.unref();
        }
    }
    onModuleDestroy() {
        if (this.startupTimer) {
            clearTimeout(this.startupTimer);
            this.startupTimer = null;
        }
    }
    async handleScheduledMaintenance() {
        if (process.env.NODE_ENV === 'test')
            return;
        this.purgeExpiredCaches();
        await this.warmHotCaches(false).catch((err) => {
            this.logger.warn(`Background cache warm skipped: ${err?.message || err}`);
        });
    }
    purgeExpiredCaches() {
        const httpPurged = this.apiCache ? this.apiCache.purgeExpired() : 0;
        const permissionPurged = permissions_guard_1.PermissionsGuard.purgeExpired();
        this.lastPurgedEntries = httpPurged + permissionPurged;
        this.lastPurgeAt = new Date().toISOString();
        return { httpPurged, permissionPurged };
    }
    async warmHotCaches(force = false) {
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
    async runWarmup(force) {
        const warmed = [];
        if (this.prisma) {
            try {
                await this.prisma.$queryRaw `SELECT 1`;
            }
            catch {
            }
        }
        const needWarm = (key, minRemainingMs = 45_000) => {
            if (force || !this.apiCache)
                return true;
            return this.apiCache.getRemainingTtlMs(key) < minRemainingMs;
        };
        const batch1 = [];
        if (this.settingsService && needWarm('org::/api/settings/company', 60_000)) {
            batch1.push(this.settingsService
                .getCompanySettings()
                .then((data) => {
                this.apiCache?.set('org::/api/settings/company', data, 180_000, ['settings']);
                warmed.push('settings');
            })
                .catch(() => { }));
        }
        if (this.subscriptionsService && needWarm('org::/api/subscriptions/plans', 60_000)) {
            batch1.push(this.subscriptionsService
                .getPlans()
                .then((data) => {
                this.apiCache?.set('org::/api/subscriptions/plans', data, 180_000, ['subscriptions']);
                warmed.push('plans');
            })
                .catch(() => { }));
        }
        if (this.analyticsService && needWarm('org::/api/analytics/dashboard', 45_000)) {
            batch1.push(this.analyticsService
                .getDashboardStats()
                .then((data) => {
                this.apiCache?.set('org::/api/analytics/dashboard', data, 150_000, ['analytics']);
                warmed.push('dashboard');
            })
                .catch(() => { }));
        }
        await Promise.all(batch1);
        const batch2 = [];
        if (this.membersService && needWarm('org::/api/members', 45_000)) {
            batch2.push(this.membersService
                .findAll({ page: '1', limit: '50', sortBy: 'memberId', sortOrder: 'asc' })
                .then((data) => {
                this.apiCache?.set('org::/api/members', data, 150_000, ['members']);
                this.apiCache?.set('org::/api/members?page=1&limit=50&sortBy=memberId&sortOrder=asc', data, 150_000, ['members']);
                warmed.push('members');
            })
                .catch(() => { }));
        }
        if (this.membersService && needWarm('org::/api/members?limit=all', 45_000)) {
            batch2.push(this.membersService
                .findAll({ limit: 'all' })
                .then((data) => {
                this.apiCache?.set('org::/api/members?limit=all', data, 150_000, ['members']);
                warmed.push('members:all');
            })
                .catch(() => { }));
        }
        if (this.billingService && needWarm('org::/api/billing/invoices', 45_000)) {
            batch2.push(this.billingService
                .getInvoices()
                .then((data) => {
                this.apiCache?.set('org::/api/billing/invoices', data, 150_000, ['billing']);
                warmed.push('invoices');
            })
                .catch(() => { }));
        }
        await Promise.all(batch2);
        const batch3 = [];
        if (this.subscriptionsService && needWarm('org::/api/subscriptions', 45_000)) {
            batch3.push(this.subscriptionsService
                .getSubscriptions()
                .then((data) => {
                this.apiCache?.set('org::/api/subscriptions', data, 150_000, ['subscriptions']);
                warmed.push('subscriptions');
            })
                .catch(() => { }));
        }
        if (this.employeesService && needWarm('org::/api/employees?limit=all&compact=true', 45_000)) {
            batch3.push(this.employeesService
                .getEmployees({ limit: 'all', compact: 'true' })
                .then((data) => {
                this.apiCache?.set('org::/api/employees?limit=all&compact=true', data, 150_000, ['employees']);
                warmed.push('employees:compact');
            })
                .catch(() => { }));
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
        let dbLatencyMs = null;
        if (this.prisma) {
            const start = Date.now();
            try {
                await this.prisma.$queryRaw `SELECT 1`;
                dbLatencyMs = Date.now() - start;
            }
            catch {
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
                permissionsEntries: permissions_guard_1.PermissionsGuard.getCacheSize(),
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
        permissions_guard_1.PermissionsGuard.clearCache();
        const warmup = await this.warmHotCaches(true);
        const status = await this.getHealthStatus();
        return {
            cleared: true,
            warmup,
            ...status,
        };
    }
};
exports.SpeedAutomationService = SpeedAutomationService;
__decorate([
    (0, schedule_1.Cron)('*/2 * * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SpeedAutomationService.prototype, "handleScheduledMaintenance", null);
exports.SpeedAutomationService = SpeedAutomationService = SpeedAutomationService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Optional)()),
    __param(1, (0, common_1.Optional)()),
    __param(2, (0, common_1.Optional)()),
    __param(3, (0, common_1.Optional)()),
    __param(4, (0, common_1.Optional)()),
    __param(5, (0, common_1.Optional)()),
    __param(6, (0, common_1.Optional)()),
    __param(7, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        api_cache_service_1.ApiCacheService,
        analytics_service_1.AnalyticsService,
        settings_service_1.SettingsService,
        subscriptions_service_1.SubscriptionsService,
        members_service_1.MembersService,
        billing_service_1.BillingService,
        employees_service_1.EmployeesService])
], SpeedAutomationService);
//# sourceMappingURL=speed-automation.service.js.map