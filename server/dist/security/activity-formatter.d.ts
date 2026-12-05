import { PrismaService } from '../prisma/prisma.service';
export interface ActivityEntityLookup {
    membersById?: Map<string, {
        id: string;
        memberId?: string | null;
        firstName?: string | null;
        lastName?: string | null;
        mobile?: string | null;
    }>;
    plansById?: Map<string, {
        id: string;
        name: string;
        durationInMonths?: number | null;
    }>;
}
export interface FormattedAuditActivity {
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
}
export declare function formatAuditLogEntry(log: {
    id?: string;
    action: string;
    resource: string;
    details?: string | null;
    createdAt: Date | string;
    user?: {
        name?: string | null;
        email?: string | null;
    } | null;
}, lookup?: ActivityEntityLookup): FormattedAuditActivity;
export declare function enrichAndFormatAuditLogs(prisma: PrismaService, logs: Array<{
    id?: string;
    action: string;
    resource: string;
    details?: string | null;
    createdAt: Date | string;
    user?: {
        name?: string | null;
        email?: string | null;
    } | null;
}>): Promise<FormattedAuditActivity[]>;
