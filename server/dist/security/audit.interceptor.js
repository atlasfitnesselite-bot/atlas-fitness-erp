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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditInterceptor = void 0;
const common_1 = require("@nestjs/common");
const operators_1 = require("rxjs/operators");
const prisma_service_1 = require("../prisma/prisma.service");
const api_cache_service_1 = require("../common/api-cache.service");
let AuditInterceptor = class AuditInterceptor {
    prisma;
    apiCache;
    constructor(prisma, apiCache) {
        this.prisma = prisma;
        this.apiCache = apiCache;
    }
    intercept(context, next) {
        const req = context.switchToHttp().getRequest();
        const { method, url, body, user } = req;
        if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(method) &&
            !url.includes('/auth/login') &&
            !url.includes('/health/clear-cache')) {
            return next.handle().pipe((0, operators_1.tap)(() => {
                this.logAction(method, url, body, user).catch(err => {
                    console.error('Failed to write audit log', err);
                });
            }));
        }
        return next.handle();
    }
    async logAction(method, url, body, user) {
        let action = 'UNKNOWN';
        if (method === 'POST')
            action = 'CREATE';
        if (method === 'PUT' || method === 'PATCH')
            action = 'UPDATE';
        if (method === 'DELETE')
            action = 'DELETE';
        const userId = user?.id || null;
        const safeBody = {};
        const heavyKeys = new Set([
            'profilePicture',
            'photo',
            'avatar',
            'image',
            'fileData',
            'document',
            'pdf',
            'attachmentDataUrl',
        ]);
        const skipNestedKeys = new Set([
            'addresses',
            'emergencyContacts',
            'documents',
            'notes',
            'subscriptions',
            'reference',
            'createdAt',
            'updatedAt',
        ]);
        if (body && typeof body === 'object') {
            for (const [key, val] of Object.entries(body)) {
                if (val === null || val === undefined || val === '')
                    continue;
                if (skipNestedKeys.has(key))
                    continue;
                if (key === 'password' || key === 'pin' || key === 'hashedPin') {
                    safeBody[key] = '***';
                }
                else if (heavyKeys.has(key)) {
                    safeBody[key] = '[MEDIA]';
                }
                else if (val && typeof val === 'object' && 'attachmentDataUrl' in val) {
                    const cloned = { ...val };
                    delete cloned.attachmentDataUrl;
                    safeBody[key] = cloned;
                }
                else if (typeof val === 'string' && val.length > 200) {
                    safeBody[key] = `${val.slice(0, 200)}...`;
                }
                else {
                    safeBody[key] = val;
                }
            }
        }
        await this.prisma.auditLog.create({
            data: {
                userId,
                action,
                resource: url,
                details: JSON.stringify(safeBody).slice(0, 1000),
            }
        });
        this.apiCache?.invalidateTags(['security', 'analytics']);
    }
};
exports.AuditInterceptor = AuditInterceptor;
exports.AuditInterceptor = AuditInterceptor = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        api_cache_service_1.ApiCacheService])
], AuditInterceptor);
//# sourceMappingURL=audit.interceptor.js.map