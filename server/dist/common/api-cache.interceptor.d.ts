import { NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { ApiCacheService } from './api-cache.service';
export declare class ApiCacheInterceptor implements NestInterceptor {
    private readonly cacheService;
    constructor(cacheService: ApiCacheService);
    intercept(context: ExecutionContext, next: CallHandler): Observable<any>;
}
