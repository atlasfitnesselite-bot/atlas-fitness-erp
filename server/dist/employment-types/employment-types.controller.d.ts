import { EmploymentTypesService, CreateEmploymentTypeDto } from './employment-types.service';
export declare class EmploymentTypesController {
    private readonly employmentTypesService;
    constructor(employmentTypesService: EmploymentTypesService);
    getEmploymentTypes(): Promise<{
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
    }[]>;
    getEmploymentTypeById(id: string): Promise<{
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
    }>;
    createEmploymentType(data: CreateEmploymentTypeDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        status: string;
    }>;
    updateEmploymentType(id: string, data: CreateEmploymentTypeDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        status: string;
    }>;
    deleteEmploymentType(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        status: string;
    }>;
}
