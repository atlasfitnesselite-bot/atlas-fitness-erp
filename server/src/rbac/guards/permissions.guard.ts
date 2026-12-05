import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  private static readonly permissionCache = new Map<
    string,
    { perms: Set<string>; expiresAt: number }
  >();
  private static readonly CACHE_TTL_MS = 60_000;

  static clearCache(userId?: string): void {
    if (userId) {
      PermissionsGuard.permissionCache.delete(userId);
    } else {
      PermissionsGuard.permissionCache.clear();
    }
  }

  static purgeExpired(): number {
    const now = Date.now();
    let purged = 0;
    for (const [key, entry] of PermissionsGuard.permissionCache.entries()) {
      if (entry.expiresAt <= now) {
        PermissionsGuard.permissionCache.delete(key);
        purged += 1;
      }
    }
    return purged;
  }

  static getCacheSize(): number {
    return PermissionsGuard.permissionCache.size;
  }

  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const request = context.switchToHttp().getRequest();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const user = request.user as { id: string } | undefined;

    if (!user) {
      throw new ForbiddenException('Access denied. User not authenticated.');
    }

    let userPermissions: Set<string>;
    const cached = PermissionsGuard.permissionCache.get(user.id);
    if (cached && cached.expiresAt > Date.now()) {
      userPermissions = cached.perms;
    } else {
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
        throw new ForbiddenException('User not found.');
      }

      userPermissions = new Set<string>();
      for (const ur of userRecord.userRoles) {
        for (const rp of ur.role.permissions) {
          userPermissions.add(
            `${rp.permission.action}:${rp.permission.resource}`,
          );
        }
      }

      PermissionsGuard.permissionCache.set(user.id, {
        perms: userPermissions,
        expiresAt: Date.now() + PermissionsGuard.CACHE_TTL_MS,
      });
    }

    const hasPermission = requiredPermissions.every((permission) =>
      userPermissions.has(permission),
    );

    if (!hasPermission) {
      throw new ForbiddenException('Access denied. Insufficient permissions.');
    }

    return true;
  }
}
