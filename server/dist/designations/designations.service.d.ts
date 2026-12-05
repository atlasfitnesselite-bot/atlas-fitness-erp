import { PrismaService } from '../prisma/prisma.service';
export declare class CreateDesignationDto {
    name: string;
    level?: string;
    description?: string;
    status?: string;
}
export declare class DesignationsService {
    private prisma;
    constructor(prisma: PrismaService);
    getDesignations(): Promise<{
        employeeCount: number;
        _count: {
            employees: number;
        };
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        level: string | null;
    }[]>;
    getDesignationById(id: string): Promise<{
        employeeCount: number;
        _count: {
            employees: number;
        };
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        level: string | null;
    }>;
    createDesignation(data: CreateDesignationDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        level: string | null;
    }>;
    updateDesignation(id: string, data: CreateDesignationDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        level: string | null;
    }>;
    deleteDesignation(id: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        level: string | null;
    }>;
}
