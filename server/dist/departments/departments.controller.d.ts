import { DepartmentsService, CreateDepartmentDto } from './departments.service';
export declare class DepartmentsController {
    private readonly departmentsService;
    constructor(departmentsService: DepartmentsService);
    getDepartments(): Promise<{
        employeeCount: number;
        _count: {
            employees: number;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        managerId: string | null;
        status: string;
        code: string;
    }[]>;
    getDepartmentById(id: string): Promise<{
        employeeCount: number;
        _count: {
            employees: number;
        };
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        managerId: string | null;
        status: string;
        code: string;
    }>;
    createDepartment(data: CreateDepartmentDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        managerId: string | null;
        status: string;
        code: string;
    }>;
    updateDepartment(id: string, data: CreateDepartmentDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        managerId: string | null;
        status: string;
        code: string;
    }>;
    deleteDepartment(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        managerId: string | null;
        status: string;
        code: string;
    }>;
}
