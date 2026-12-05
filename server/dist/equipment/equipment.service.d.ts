import { OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
export declare class EquipmentService implements OnModuleInit {
    private readonly prisma;
    private readonly notificationsService;
    private readonly logger;
    private schemaEnsured;
    constructor(prisma: PrismaService, notificationsService: NotificationsService);
    onModuleInit(): Promise<void>;
    private ensureSchemaColumns;
    private parseOptionalDate;
    private pickEquipmentPayload;
    getEquipment(filters: {
        category?: string;
        status?: string;
        location?: string;
    }): Promise<({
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
        name: string;
        createdAt: Date;
        updatedAt: Date;
        purchasePrice: number | null;
        category: string;
        status: string;
        notes: string | null;
        location: string | null;
        photoUrl: string | null;
        equipmentId: string;
        brand: string | null;
        model: string | null;
        purchaseDate: Date | null;
        warrantyExpiry: Date | null;
        lastServiceDate: Date | null;
        nextServiceDate: Date | null;
        qrCode: string | null;
    })[]>;
    createEquipment(data: any): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        purchasePrice: number | null;
        category: string;
        status: string;
        notes: string | null;
        location: string | null;
        photoUrl: string | null;
        equipmentId: string;
        brand: string | null;
        model: string | null;
        purchaseDate: Date | null;
        warrantyExpiry: Date | null;
        lastServiceDate: Date | null;
        nextServiceDate: Date | null;
        qrCode: string | null;
    }>;
    updateEquipment(id: string, data: any): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        purchasePrice: number | null;
        category: string;
        status: string;
        notes: string | null;
        location: string | null;
        photoUrl: string | null;
        equipmentId: string;
        brand: string | null;
        model: string | null;
        purchaseDate: Date | null;
        warrantyExpiry: Date | null;
        lastServiceDate: Date | null;
        nextServiceDate: Date | null;
        qrCode: string | null;
    }>;
    getFaultReports(equipmentId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: string;
        reportedBy: string;
        resolvedAt: Date | null;
        photoUrl: string | null;
        equipmentId: string;
        severity: string;
        resolvedPhotoUrl: string | null;
        technicianNotes: string | null;
    }[]>;
    reportFault(equipmentId: string, data: any, reportedBy?: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: string;
        reportedBy: string;
        resolvedAt: Date | null;
        photoUrl: string | null;
        equipmentId: string;
        severity: string;
        resolvedPhotoUrl: string | null;
        technicianNotes: string | null;
    }>;
    resolveFault(faultId: string, payload?: string | {
        technicianNotes?: string;
        resolvedPhotoUrl?: string;
        nextServiceDate?: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string;
        status: string;
        reportedBy: string;
        resolvedAt: Date | null;
        photoUrl: string | null;
        equipmentId: string;
        severity: string;
        resolvedPhotoUrl: string | null;
        technicianNotes: string | null;
    }>;
}
