import { PrismaService } from '../prisma/prisma.service';
export declare class FacilitiesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getMaintenanceTickets(): Promise<{
        equipment: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        issue: string;
        priority: string;
        reportedBy: string;
        resolvedAt: Date | null;
    }[]>;
    createMaintenanceTicket(data: {
        equipment: string;
        issue: string;
        priority: string;
        reportedBy: string;
    }): Promise<{
        equipment: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        issue: string;
        priority: string;
        reportedBy: string;
        resolvedAt: Date | null;
    }>;
    resolveMaintenanceTicket(id: string): Promise<{
        equipment: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        issue: string;
        priority: string;
        reportedBy: string;
        resolvedAt: Date | null;
    }>;
    getCleaningZones(): Promise<void>;
    createCleaningZone(data: {
        name: string;
        shift: string;
        tasks: {
            name: string;
        }[];
    }): Promise<void>;
    toggleCleaningTask(id: string, isCompleted: boolean): Promise<void>;
}
