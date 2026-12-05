import { Injectable } from '@nestjs/common';

interface CacheEntry<T = any> {
  value: T;
  expiresAt: number;
  tags: string[];
}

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

const MUTATION_TAG_COUPLE: Record<string, string[]> = {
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

@Injectable()
export class ApiCacheService {
  private readonly store = new Map<string, CacheEntry>();
  private readonly inFlight = new Map<string, Promise<any>>();
  private readonly maxEntries = 500;
  private version = 0;

  getTtlMs(url: string): number {
    if (!url) return 0;
    const clean = url.split('?')[0].toLowerCase();
    if (NO_CACHE_PREFIXES.some((p) => clean.startsWith(p))) return 0;
    if (/\/(pdf|docx|export|download|receipt|webhook)/i.test(clean)) return 0;
    if (REFERENCE_PREFIXES.some((p) => clean.startsWith(p))) return 180_000;
    if (clean.startsWith('/api/analytics') || clean.startsWith('/api/security')) {
      return 120_000;
    }
    return 90_000;
  }

  buildRequestCacheKey(req: any, url: string): string {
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

  extractResource(url: string): string {
    const clean = String(url || '').split('?')[0];
    const match = clean.match(/^\/?api\/([^/?]+)/i);
    return match ? match[1].toLowerCase() : 'global';
  }

  resolveTags(url: string): string[] {
    const resource = this.extractResource(url);
    return [resource];
  }

  get<T = any>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh LRU order on read
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  set<T = any>(key: string, value: T, ttlMs: number, tags: string[] = []): void {
    if (ttlMs <= 0) return;
    if (this.store.size >= this.maxEntries && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
      tags,
    });
  }

  getInFlight(key: string): Promise<any> | undefined {
    return this.inFlight.get(key);
  }

  setInFlight(key: string, promise: Promise<any>): void {
    this.inFlight.set(key, promise);
  }

  clearInFlight(key: string): void {
    this.inFlight.delete(key);
  }

  invalidateTags(tags: string[]): void {
    this.version += 1;
    const tagSet = new Set(tags.map((t) => t.toLowerCase()));
    for (const [key, entry] of this.store.entries()) {
      if (entry.tags.some((t) => tagSet.has(t))) {
        this.store.delete(key);
      }
    }
  }

  invalidateForMutation(url: string): void {
    const resource = this.extractResource(url);
    const coupled = MUTATION_TAG_COUPLE[resource] || [
      resource,
      'analytics',
      'reports',
      'security',
    ];
    this.invalidateTags(coupled);
  }

  getVersion(): number {
    return this.version;
  }

  getRemainingTtlMs(key: string): number {
    const entry = this.store.get(key);
    if (!entry) return 0;
    const rem = entry.expiresAt - Date.now();
    if (rem <= 0) {
      this.store.delete(key);
      return 0;
    }
    return rem;
  }

  purgeExpired(): number {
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

  clearAll(): void {
    this.version += 1;
    this.store.clear();
    this.inFlight.clear();
  }
}
