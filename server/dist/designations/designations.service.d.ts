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
        createdAt: Date;
        updatedAt: Date;
        name: string;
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
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        status: string;
        level: string | null;
    }>;
    createDesignation(data: CreateDesignationDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        status: string;
        level: string | null;
    }>;
    updateDesignation(id: string, data: CreateDesignationDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        status: string;
        level: string | null;
    }>;
    deleteDesignation(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        status: string;
        level: string | null;
    }>;
}
