import { AppService } from './app.service';
import { SpeedAutomationService } from './common/speed-automation.service';
export declare class AppController {
    private readonly appService;
    private readonly speedAutomation?;
    constructor(appService: AppService, speedAutomation?: SpeedAutomationService | undefined);
    getHello(): string;
    getHealth(): Promise<{
        status: string;
        db: string;
        dbLatencyMs: number | null;
        cache: {
            permissionsEntries: number;
            entries: number;
            maxEntries: number;
            inFlight: number;
            version: number;
        } | {
            permissionsEntries: number;
            entries: number;
        };
        automation: {
            lastPurgeAt: string | null;
            lastPurgedEntries: number;
            lastWarmAt: string | null;
            totalWarmRuns: number;
        };
        costGuard: {
            mode: string;
            autoWarmCron: boolean;
            keepAliveEnabled: boolean;
            oldDbSyncEnabled: boolean;
        };
        timestamp: string;
    } | {
        status: string;
        timestamp: string;
    }>;
    warmupCaches(): Promise<Record<string, any>>;
    clearAndWarmCaches(): Promise<{
        status: string;
        db: string;
        dbLatencyMs: number | null;
        cache: {
            permissionsEntries: number;
            entries: number;
            maxEntries: number;
            inFlight: number;
            version: number;
        } | {
            permissionsEntries: number;
            entries: number;
        };
        automation: {
            lastPurgeAt: string | null;
            lastPurgedEntries: number;
            lastWarmAt: string | null;
            totalWarmRuns: number;
        };
        costGuard: {
            mode: string;
            autoWarmCron: boolean;
            keepAliveEnabled: boolean;
            oldDbSyncEnabled: boolean;
        };
        timestamp: string;
        cleared: boolean;
        warmup: Record<string, any>;
    } | {
        cleared: boolean;
        timestamp: string;
    }>;
}
