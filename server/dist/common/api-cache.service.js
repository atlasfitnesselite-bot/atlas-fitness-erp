"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiCacheService = void 0;
const common_1 = require("@nestjs/common");
const REFERENCE_PREFIXES = [
    '/api/subscriptions/plans',
    '/api/settings/company',
    '/api/departments',
    '/api/designations',
    '/api/employment-types',
    '/api/pt/packages',
    '/api/pt/trainers',
    '/api/leave/types',
    '/api/shifts',
    '/api/expenses/categories',
];
const ORG_SHARED_PREFIXES = [
    '/api/analytics/dashboard',
    '/api/analytics/manager-dashboard',
    '/api/analytics/reception-dashboard',
    '/api/members',
    '/api/subscriptions',
    '/api/billing',
    '/api/settings/company',
    '/api/employees',
    '/api/departments',
    '/api/designations',
    '/api/employment-types',
    '/api/pt/packages',
    '/api/pt/trainers',
    '/api/leave/types',
    '/api/shifts',
    '/api/expenses',
    '/api/assets',
    '/api/facilities',
    '/api/classes',
    '/api/cafe',
    '/api/equipment',
    '/api/cleaning',
    '/api/security',
];
const NO_CACHE_PREFIXES = [
    '/api/auth',
    '/api/kiosk',
    '/api/chat',
    '/api/notifications',
    '/api/settings/theme',
    '/api/health',
];
const MUTATION_TAG_COUPLE = {
    members: ['members', 'subscriptions', 'billing', 'analytics', 'reports', 'security'],
    subscriptions: ['subscriptions', 'members', 'billing', 'analytics', 'reports', 'security'],
    memberships: ['subscriptions', 'members', 'billing', 'analytics', 'reports', 'security'],
    billing: ['billing', 'members', 'subscriptions', 'analytics', 'reports', 'security'],
    employees: ['employees', 'pt', 'attendance', 'leave', 'shift', 'analytics', 'security'],
    pt: ['pt', 'billing', 'employees', 'analytics', 'reports', 'security'],
    attendance: ['attendance', 'analytics', 'reports', 'security'],
    leave: ['leave', 'analytics', 'security'],
    shift: ['shift', 'analytics', 'security'],
    expenses: ['expenses', 'analytics', 'reports', 'security'],
    cafe: ['cafe', 'analytics', 'reports', 'security'],
    cleaning: ['cleaning', 'analytics', 'security'],
    equipment: ['equipment', 'assets', 'analytics', 'security'],
    assets: ['assets', 'analytics', 'security'],
    tasks: ['tasks', 'analytics', 'security'],
    rbac: ['employees', 'security'],
    settings: ['settings', 'reports', 'billing', 'security'],
};
let ApiCacheService = class ApiCacheService {
    store = new Map();
    inFlight = new Map();
    maxEntries = 500;
    version = 0;
    getTtlMs(url) {
        if (!url)
            return 0;
        const clean = url.split('?')[0].toLowerCase();
        if (NO_CACHE_PREFIXES.some((p) => clean.startsWith(p)))
            return 0;
        if (/\/(pdf|docx|export|download|receipt|webhook)/i.test(clean))
            return 0;
        if (REFERENCE_PREFIXES.some((p) => clean.startsWith(p)))
            return 180_000;
        if (clean.startsWith('/api/analytics') || clean.startsWith('/api/security')) {
            return 120_000;
        }
        return 90_000;
    }
    buildRequestCacheKey(req, url) {
        const clean = String(url || '').split('?')[0].toLowerCase();
        if (ORG_SHARED_PREFIXES.some((p) => clean.startsWith(p))) {
            return `org::${url}`;
        }
        const userId = String(req?.user?.id || req?.user?.userId || 'anon');
        const rolesKey = Array.isArray(req?.user?.roles)
            ? req.user.roles.join(',')
            : String(req?.user?.role || '');
        return `${userId}:${rolesKey}::${url}`;
    }
    extractResource(url) {
        const clean = String(url || '').split('?')[0];
        const match = clean.match(/^\/?api\/([^/?]+)/i);
        return match ? match[1].toLowerCase() : 'global';
    }
    resolveTags(url) {
        const resource = this.extractResource(url);
        return [resource];
    }
    get(key) {
        const entry = this.store.get(key);
        if (!entry)
            return undefined;
        if (entry.expiresAt <= Date.now()) {
            this.store.delete(key);
            return undefined;
        }
        this.store.delete(key);
        this.store.set(key, entry);
        return entry.value;
    }
    set(key, value, ttlMs, tags = []) {
        if (ttlMs <= 0)
            return;
        if (this.store.size >= this.maxEntries && !this.store.has(key)) {
            const oldestKey = this.store.keys().next().value;
            if (oldestKey)
                this.store.delete(oldestKey);
        }
        this.store.set(key, {
            value,
            expiresAt: Date.now() + ttlMs,
            tags,
        });
    }
    getInFlight(key) {
        return this.inFlight.get(key);
    }
    setInFlight(key, promise) {
        this.inFlight.set(key, promise);
    }
    clearInFlight(key) {
        this.inFlight.delete(key);
    }
    invalidateTags(tags) {
        this.version += 1;
        const tagSet = new Set(tags.map((t) => t.toLowerCase()));
        for (const [key, entry] of this.store.entries()) {
            if (entry.tags.some((t) => tagSet.has(t))) {
                this.store.delete(key);
            }
        }
    }
    invalidateForMutation(url) {
        const resource = this.extractResource(url);
        const coupled = MUTATION_TAG_COUPLE[resource] || [
            resource,
            'analytics',
            'reports',
            'security',
        ];
        this.invalidateTags(coupled);
    }
    getVersion() {
        return this.version;
    }
    getRemainingTtlMs(key) {
        const entry = this.store.get(key);
        if (!entry)
            return 0;
        const rem = entry.expiresAt - Date.now();
        if (rem <= 0) {
            this.store.delete(key);
            return 0;
        }
        return rem;
    }
    purgeExpired() {
        const now = Date.now();
        let purged = 0;
        for (const [key, entry] of this.store.entries()) {
            if (entry.expiresAt <= now) {
                this.store.delete(key);
                purged += 1;
            }
        }
        return purged;
    }
    getStats() {
        this.purgeExpired();
        return {
            entries: this.store.size,
            maxEntries: this.maxEntries,
            inFlight: this.inFlight.size,
            version: this.version,
        };
    }
    clearAll() {
        this.version += 1;
        this.store.clear();
        this.inFlight.clear();
    }
};
exports.ApiCacheService = ApiCacheService;
exports.ApiCacheService = ApiCacheService = __decorate([
    (0, common_1.Injectable)()
], ApiCacheService);
//# sourceMappingURL=api-cache.service.js.map