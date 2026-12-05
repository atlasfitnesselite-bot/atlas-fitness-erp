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
var PermissionsGuard_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionsGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const permissions_decorator_1 = require("../decorators/permissions.decorator");
const prisma_service_1 = require("../../prisma/prisma.service");
let PermissionsGuard = class PermissionsGuard {
    static { PermissionsGuard_1 = this; }
    reflector;
    prisma;
    static permissionCache = new Map();
    static CACHE_TTL_MS = 60_000;
    static clearCache(userId) {
        if (userId) {
            PermissionsGuard_1.permissionCache.delete(userId);
        }
        else {
            PermissionsGuard_1.permissionCache.clear();
        }
    }
    static purgeExpired() {
        const now = Date.now();
        let purged = 0;
        for (const [key, entry] of PermissionsGuard_1.permissionCache.entries()) {
            if (entry.expiresAt <= now) {
                PermissionsGuard_1.permissionCache.delete(key);
                purged += 1;
            }
        }
        return purged;
    }
    static getCacheSize() {
        return PermissionsGuard_1.permissionCache.size;
    }
    constructor(reflector, prisma) {
        this.reflector = reflector;
        this.prisma = prisma;
    }
    async canActivate(context) {
        const requiredPermissions = this.reflector.getAllAndOverride(permissions_decorator_1.PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);
        if (!requiredPermissions || requiredPermissions.length === 0) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user) {
            throw new common_1.ForbiddenException('Access denied. User not authenticated.');
        }
        let userPermissions;
        const cached = PermissionsGuard_1.permissionCache.get(user.id);
        if (cached && cached.expiresAt > Date.now()) {
            userPermissions = cached.perms;
        }
        else {
            const userRecord = await this.prisma.user.findUnique({
                where: { id: user.id },
                select: {
                    id: true,
                    userRoles: {
                        select: {
                            role: {
                                select: {
                                    permissions: {
                                        select: {
                                            permission: {
                                                select: {
                                                    action: true,
                                                    resource: true,
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });
            if (!userRecord) {
                throw new common_1.ForbiddenException('User not found.');
            }
            userPermissions = new Set();
            for (const ur of userRecord.userRoles) {
                for (const rp of ur.role.permissions) {
                    userPermissions.add(`${rp.permission.action}:${rp.permission.resource}`);
                }
            }
            PermissionsGuard_1.permissionCache.set(user.id, {
                perms: userPermissions,
                expiresAt: Date.now() + PermissionsGuard_1.CACHE_TTL_MS,
            });
        }
        const hasPermission = requiredPermissions.every((permission) => userPermissions.has(permission));
        if (!hasPermission) {
            throw new common_1.ForbiddenException('Access denied. Insufficient permissions.');
        }
        return true;
    }
};
exports.PermissionsGuard = PermissionsGuard;
exports.PermissionsGuard = PermissionsGuard = PermissionsGuard_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        prisma_service_1.PrismaService])
], PermissionsGuard);
//# sourceMappingURL=permissions.guard.js.map