import { NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { ApiCacheService } from '../common/api-cache.service';
export declare class AuditInterceptor implements NestInterceptor {
    private prisma;
    private readonly apiCache?;
    constructor(prisma: PrismaService, apiCache?: ApiCacheService | undefined);
    intercept(context: ExecutionContext, next: CallHandler): Observable<any>;
    private logAction;
}
