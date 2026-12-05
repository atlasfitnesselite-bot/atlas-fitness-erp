export declare class ApiCacheService {
    private readonly store;
    private readonly inFlight;
    private readonly maxEntries;
    private version;
    getTtlMs(url: string): number;
    buildRequestCacheKey(req: any, url: string): string;
    extractResource(url: string): string;
    resolveTags(url: string): string[];
    get<T = any>(key: string): T | undefined;
    set<T = any>(key: string, value: T, ttlMs: number, tags?: string[]): void;
    getInFlight(key: string): Promise<any> | undefined;
    setInFlight(key: string, promise: Promise<any>): void;
    clearInFlight(key: string): void;
    invalidateTags(tags: string[]): void;
    invalidateForMutation(url: string): void;
    getVersion(): number;
    getRemainingTtlMs(key: string): number;
    purgeExpired(): number;
    getStats(): {
        entries: number;
        maxEntries: number;
        inFlight: number;
        version: number;
    };
    clearAll(): void;
}
