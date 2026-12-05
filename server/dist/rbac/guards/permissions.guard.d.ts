import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
export declare class PermissionsGuard implements CanActivate {
    private reflector;
    private prisma;
    private static readonly permissionCache;
    private static readonly CACHE_TTL_MS;
    static clearCache(userId?: string): void;
    static purgeExpired(): number;
    static getCacheSize(): number;
    constructor(reflector: Reflector, prisma: PrismaService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
