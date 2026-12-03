import { EquipmentService } from './equipment.service';
export declare class EquipmentController {
    private readonly equipmentService;
    constructor(equipmentService: EquipmentService);
    getEquipment(category?: string, status?: string, location?: string): Promise<({
        _count: {
            faultReports: number;
        };
        faultReports: {
            id: string;
            createdAt: Date;
            description: string;
            status: string;
            photoUrl: string | null;
            severity: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        notes: string | null;
        location: string | null;
        category: string;
        photoUrl: string | null;
        equipmentId: string;
        brand: string | null;
        model: string | null;
        purchaseDate: Date | null;
        purchasePrice: number | null;
        warrantyExpiry: Date | null;
        lastServiceDate: Date | null;
        nextServiceDate: Date | null;
        qrCode: string | null;
    })[]>;
    createEquipment(data: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        notes: string | null;
        location: string | null;
        category: string;
        photoUrl: string | null;
        equipmentId: string;
        brand: string | null;
        model: string | null;
        purchaseDate: Date | null;
        purchasePrice: number | null;
        warrantyExpiry: Date | null;
        lastServiceDate: Date | null;
        nextServiceDate: Date | null;
        qrCode: string | null;
    }>;
    updateEquipment(id: string, data: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        notes: string | null;
        location: string | null;
        category: string;
        photoUrl: string | null;
        equipmentId: string;
        brand: string | null;
        model: string | null;
        purchaseDate: Date | null;
        purchasePrice: number | null;
        warrantyExpiry: Date | null;
        lastServiceDate: Date | null;
        nextServiceDate: Date | null;
        qrCode: string | null;
    }>;
    getFaultReports(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: string;
        photoUrl: string | null;
        equipmentId: string;
        resolvedAt: Date | null;
        reportedBy: string;
        severity: string;
        resolvedPhotoUrl: string | null;
        technicianNotes: string | null;
    }[]>;
    reportFault(id: string, data: any, req: {
        user?: {
            id?: string;
            email?: string;
        };
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: string;
        photoUrl: string | null;
        equipmentId: string;
        resolvedAt: Date | null;
        reportedBy: string;
        severity: string;
        resolvedPhotoUrl: string | null;
        technicianNotes: string | null;
    }>;
    resolveFault(faultId: string, body: {
        technicianNotes?: string;
        resolvedPhotoUrl?: string;
        nextServiceDate?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: string;
        photoUrl: string | null;
        equipmentId: string;
        resolvedAt: Date | null;
        reportedBy: string;
        severity: string;
        resolvedPhotoUrl: string | null;
        technicianNotes: string | null;
    }>;
}
