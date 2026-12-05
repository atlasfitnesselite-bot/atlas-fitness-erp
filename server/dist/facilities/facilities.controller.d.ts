import { FacilitiesService } from './facilities.service';
export declare class FacilitiesController {
    private readonly facilitiesService;
    constructor(facilitiesService: FacilitiesService);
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
    createMaintenanceTicket(data: any): Promise<{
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
    createCleaningZone(data: any): Promise<void>;
    toggleCleaningTask(id: string, isCompleted: boolean): Promise<void>;
}
