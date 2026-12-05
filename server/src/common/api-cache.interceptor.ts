import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  StreamableFile,
} from '@nestjs/common';
import { Observable, of, from, lastValueFrom } from 'rxjs';
import { ApiCacheService } from './api-cache.service';
import { PermissionsGuard } from '../rbac/guards/permissions.guard';

@Injectable()
export class ApiCacheInterceptor implements NestInterceptor {
  constructor(private readonly cacheService: ApiCacheService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const method = String(req?.method || 'GET').toUpperCase();
    const url = String(req?.originalUrl || req?.url || '');

    if (method !== 'GET') {
      return next.handle().pipe((source) =>
        new Observable((observer) => {
          return source.subscribe({
            next: (val) => {
              this.cacheService.invalidateForMutation(url);
              if (/^\/?api\/(rbac|employees)/i.test(url)) {
                PermissionsGuard.clearCache(req?.params?.id);
              }
              observer.next(val);
            },
            error: (err) => observer.error(err),
            complete: () => observer.complete(),
          });
        }),
      );
    }

    const bypass =
      String(req?.headers?.['cache-control'] || '').includes('no-cache') ||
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
      return of(cached);
    }

    const existingInFlight = this.cacheService.getInFlight(cacheKey);
    if (existingInFlight) {
      return from(existingInFlight);
    }

    const startVersion = this.cacheService.getVersion();
    const tags = this.cacheService.resolveTags(url);

    const pending = lastValueFrom(next.handle(), { defaultValue: undefined })
      .then((data) => {
        if (
          this.cacheService.getVersion() === startVersion &&
          !res?.headersSent &&
          data !== undefined &&
          data !== null &&
          !Buffer.isBuffer(data) &&
          !(data instanceof StreamableFile)
        ) {
          this.cacheService.set(cacheKey, data, ttlMs, tags);
        }
        return data;
      })
      .finally(() => {
        this.cacheService.clearInFlight(cacheKey);
      });

    this.cacheService.setInFlight(cacheKey, pending);
    return from(pending);
  }
}
