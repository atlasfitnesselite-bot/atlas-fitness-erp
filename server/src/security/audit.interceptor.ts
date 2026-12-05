import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Optional } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { PrismaService } from '../prisma/prisma.service';
import { ApiCacheService } from '../common/api-cache.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private prisma: PrismaService,
    @Optional() private readonly apiCache?: ApiCacheService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, url, body, user } = req;

    // Only log POST, PUT, DELETE, PATCH requests
    if (
      ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method) &&
      !url.includes('/auth/login') &&
      !url.includes('/health/clear-cache')
    ) {
      return next.handle().pipe(
        tap(() => {
          // Log asynchronously after the request completes successfully
          this.logAction(method, url, body, user).catch(err => {
            console.error('Failed to write audit log', err);
          });
        }),
      );
    }

    return next.handle();
  }

  private async logAction(method: string, url: string, body: any, user: any) {
    let action = 'UNKNOWN';
    if (method === 'POST') action = 'CREATE';
    if (method === 'PUT' || method === 'PATCH') action = 'UPDATE';
    if (method === 'DELETE') action = 'DELETE';

    const userId = user?.id || null;

    // Strip passwords, empty fields, noisy nested relations, and bulky media payloads
    const safeBody: Record<string, any> = {};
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
        if (val === null || val === undefined || val === '') continue;
        if (skipNestedKeys.has(key)) continue;
        if (key === 'password' || key === 'pin' || key === 'hashedPin') {
          safeBody[key] = '***';
        } else if (heavyKeys.has(key)) {
          safeBody[key] = '[MEDIA]';
        } else if (val && typeof val === 'object' && 'attachmentDataUrl' in (val as Record<string, any>)) {
          const cloned = { ...(val as Record<string, any>) };
          delete cloned.attachmentDataUrl;
          safeBody[key] = cloned;
        } else if (typeof val === 'string' && val.length > 200) {
          safeBody[key] = `${val.slice(0, 200)}...`;
        } else {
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
}
