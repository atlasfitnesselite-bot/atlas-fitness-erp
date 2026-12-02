export declare function normalizeOrigin(origin: string): string;
export declare function getEnvCorsOrigins(): string[];
export declare function isOriginAllowed(origin?: string): boolean;
export declare function resolveFrontendBaseUrl(requestOrigin?: string): string;
export declare function getCorsConfig(): {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => void;
    credentials: boolean;
};
