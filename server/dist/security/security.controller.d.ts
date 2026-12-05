import { PrismaService } from '../prisma/prisma.service';
export declare class SecurityController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getLoginHistory(): Promise<({
        user: {
            email: string;
            name: string;
        };
    } & {
        id: string;
        userId: string;
        createdAt: Date;
        status: string;
        ipAddress: string | null;
        userAgent: string | null;
    })[]>;
    getAuditLogs(): Promise<{
        action: string;
        actionLabel: string;
        module: string;
        title: string;
        summary: string;
        description: string;
        actorName: string;
        actorEmail?: string | null;
        resource: string;
        details: string;
        createdAt: Date | string;
        user: {
            email: string;
            name: string;
        } | null;
        id: string;
        userId: string | null;
    }[]>;
}
