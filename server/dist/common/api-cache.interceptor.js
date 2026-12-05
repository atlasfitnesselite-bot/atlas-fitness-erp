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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiCacheInterceptor = void 0;
const common_1 = require("@nestjs/common");
const rxjs_1 = require("rxjs");
const api_cache_service_1 = require("./api-cache.service");
const permissions_guard_1 = require("../rbac/guards/permissions.guard");
let ApiCacheInterceptor = class ApiCacheInterceptor {
    cacheService;
    constructor(cacheService) {
        this.cacheService = cacheService;
    }
    intercept(context, next) {
        if (context.getType() !== 'http') {
            return next.handle();
        }
        const req = context.switchToHttp().getRequest();
        const res = context.switchToHttp().getResponse();
        const method = String(req?.method || 'GET').toUpperCase();
        const url = String(req?.originalUrl || req?.url || '');
        if (method !== 'GET') {
            return next.handle().pipe((source) => new rxjs_1.Observable((observer) => {
                return source.subscribe({
                    next: (val) => {
                        this.cacheService.invalidateForMutation(url);
                        if (/^\/?api\/(rbac|employees)/i.test(url)) {
                            permissions_guard_1.PermissionsGuard.clearCache(req?.params?.id);
                        }
                        observer.next(val);
                    },
                    error: (err) => observer.error(err),
                    complete: () => observer.complete(),
                });
            }));
        }
        const bypass = String(req?.headers?.['cache-control'] || '').includes('no-cache') ||
            String(req?.headers?.['x-bypass-cache'] || '') === 'true' ||
            String(req?.query?.refresh || '') === 'true' ||
            Boolean(req?.query?._t);
        if (bypass) {
            return next.handle();
        }
        const ttlMs = this.cacheService.getTtlMs(url);
        if (ttlMs <= 0) {
            return next.handle();
        }
        const userId = String(req?.user?.id || req?.user?.userId || 'anon');
        const rolesKey = Array.isArray(req?.user?.roles)
            ? req.user.roles.join(',')
            : String(req?.user?.role || '');
        const cacheKey = `${userId}:${rolesKey}::${url}`;
        const cached = this.cacheService.get(cacheKey);
        if (cached !== undefined) {
            return (0, rxjs_1.of)(cached);
        }
        const existingInFlight = this.cacheService.getInFlight(cacheKey);
        if (existingInFlight) {
            return (0, rxjs_1.from)(existingInFlight);
        }
        const startVersion = this.cacheService.getVersion();
        const tags = this.cacheService.resolveTags(url);
        const pending = (0, rxjs_1.lastValueFrom)(next.handle(), { defaultValue: undefined })
            .then((data) => {
            if (this.cacheService.getVersion() === startVersion &&
                !res?.headersSent &&
                data !== undefined &&
                data !== null &&
                !Buffer.isBuffer(data) &&
                !(data instanceof common_1.StreamableFile)) {
                this.cacheService.set(cacheKey, data, ttlMs, tags);
            }
            return data;
        })
            .finally(() => {
            this.cacheService.clearInFlight(cacheKey);
        });
        this.cacheService.setInFlight(cacheKey, pending);
        return (0, rxjs_1.from)(pending);
    }
};
exports.ApiCacheInterceptor = ApiCacheInterceptor;
exports.ApiCacheInterceptor = ApiCacheInterceptor = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [api_cache_service_1.ApiCacheService])
], ApiCacheInterceptor);
//# sourceMappingURL=api-cache.interceptor.js.map