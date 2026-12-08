import { EmployeesService } from './employees.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
export declare class EmployeesController {
    private readonly employeesService;
    constructor(employeesService: EmployeesService);
    getEmployees(search?: string, departmentId?: string, designationId?: string, employmentTypeId?: string, status?: string, managerId?: string, page?: string, limit?: string, sortBy?: string, sortOrder?: 'asc' | 'desc'): Promise<{
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        items: {
            department: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                status: string;
                managerId: string | null;
                code: string;
            } | null;
            designation: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                status: string;
                level: string | null;
            } | null;
            employmentType: {
                id: string;
                name: string;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                status: string;
            } | null;
            id: string;
            email: string;
            createdAt: Date;
            updatedAt: Date;
            userId: string | null;
            firstName: string;
            lastName: string;
            mobile: string | null;
            status: string;
            gender: string | null;
            joiningDate: Date;
            employeeId: string;
            departmentId: string | null;
            designationId: string | null;
            employmentTypeId: string | null;
            workLocation: string | null;
            manager: {
                id: string;
                firstName: string;
                lastName: string;
                employeeId: string;
            } | null;
        }[];
    }>;
    getOrgStructure(): Promise<{
        department: {
            name: string;
        } | null;
        designation: {
            name: string;
        } | null;
        id: string;
        firstName: string;
        lastName: string;
        profilePicture: string | null;
        employeeId: string;
        managerId: string | null;
    }[]>;
    createEmployee(data: CreateEmployeeDto): Promise<{
        id: string;
        email: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string | null;
        firstName: string;
        lastName: string;
        mobile: string | null;
        status: string;
        profilePicture: string | null;
        gender: string | null;
        dateOfBirth: Date | null;
        bloodGroup: string | null;
        nationality: string | null;
        joiningDate: Date;
        maritalStatus: string | null;
        employeeId: string;
        departmentId: string | null;
        designationId: string | null;
        employmentTypeId: string | null;
        probationEnd: Date | null;
        confirmationDate: Date | null;
        managerId: string | null;
        workLocation: string | null;
        hashedPin: string | null;
    }>;
    updateEmployee(id: string, data: CreateEmployeeDto): Promise<{
        id: string;
        email: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string | null;
        firstName: string;
        lastName: string;
        mobile: string | null;
        status: string;
        profilePicture: string | null;
        gender: string | null;
        dateOfBirth: Date | null;
        bloodGroup: string | null;
        nationality: string | null;
        joiningDate: Date;
        maritalStatus: string | null;
        employeeId: string;
        departmentId: string | null;
        designationId: string | null;
        employmentTypeId: string | null;
        probationEnd: Date | null;
        confirmationDate: Date | null;
        managerId: string | null;
        workLocation: string | null;
        hashedPin: string | null;
    }>;
    deleteEmployee(id: string): Promise<{
        id: string;
        email: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string | null;
        firstName: string;
        lastName: string;
        mobile: string | null;
        status: string;
        profilePicture: string | null;
        gender: string | null;
        dateOfBirth: Date | null;
        bloodGroup: string | null;
        nationality: string | null;
        joiningDate: Date;
        maritalStatus: string | null;
        employeeId: string;
        departmentId: string | null;
        designationId: string | null;
        employmentTypeId: string | null;
        probationEnd: Date | null;
        confirmationDate: Date | null;
        managerId: string | null;
        workLocation: string | null;
        hashedPin: string | null;
    }>;
    bulkDelete(body: {
        ids: string[];
    }): Promise<import("@prisma/client").Prisma.BatchPayload>;
    bulkUpdateStatus(body: {
        ids: string[];
        status: string;
    }): Promise<import("@prisma/client").Prisma.BatchPayload>;
    importEmployees(body: {
        employees: CreateEmployeeDto[];
    }): Promise<{
        success: boolean;
        results: ({
            email: string;
            success: boolean;
            id: string;
            error?: undefined;
        } | {
            email: string;
            success: boolean;
            error: string;
            id?: undefined;
        })[];
    }>;
    getEmployeeAttendance(id: string, month?: string, year?: string): Promise<{
        records: {
            overtime: number;
            earlyExit: boolean;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            clockIn: Date | null;
            employeeId: string;
            date: Date;
            clockOut: Date | null;
            breakStart: Date | null;
            breakEnd: Date | null;
            workingHours: number;
            breakDuration: number;
            lateMinutes: number;
            clockInPhoto: string | null;
            clockOutPhoto: string | null;
        }[];
        summary: {
            totalPresent: number;
            totalAbsent: number;
            totalLate: number;
            totalWorkingHours: number;
            totalOvertime: number;
            avgWorkingHours: number;
        };
    }>;
    getEmployeeLeaveBalance(id: string): Promise<({
        leaveType: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            status: string;
            code: string;
            isPaid: boolean;
            maxDaysPerYear: number;
            carryForwardAllowed: boolean;
            encashmentAllowed: boolean;
            requiresApproval: boolean;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        year: number;
        leaveTypeId: string;
        allocated: number;
        used: number;
        carriedForward: number;
        balance: number;
    })[]>;
    getEmployeeShifts(id: string): Promise<({
        shift: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            status: string;
            startTime: string;
            endTime: string;
            breakDuration: number;
            type: string;
            code: string;
            color: string;
            gracePeriod: number;
            lateThreshold: number;
            earlyExitThreshold: number;
            minWorkingHours: number;
            maxWorkingHours: number;
            overtimeEligibility: boolean;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        startDate: Date;
        endDate: Date | null;
        shiftId: string;
    })[]>;
    getEmployeeNotes(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        type: string;
        content: string;
        authorId: string;
    }[]>;
    createEmployeeNote(id: string, req: {
        user?: {
            id?: string;
        };
    }, body: {
        content: string;
        type: string;
    }): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        type: string;
        content: string;
        authorId: string;
    }>;
    getEmployeeDocuments(id: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        category: string;
        employeeId: string;
        version: number;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        fileName: string;
    }[]>;
    addEmployeeDocument(id: string, body: {
        name: string;
        fileName: string;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
    }): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        category: string;
        employeeId: string;
        version: number;
        fileUrl: string;
        fileSize: number;
        mimeType: string;
        fileName: string;
    }>;
    deleteEmployeeDocument(id: string, docId: string): Promise<{
        success: boolean;
    }>;
    getEmployeeById(id: string): Promise<{
        department: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            status: string;
            managerId: string | null;
            code: string;
        } | null;
        designation: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            status: string;
            level: string | null;
        } | null;
        employmentType: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            description: string | null;
            status: string;
        } | null;
        payrollStructure: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            baseSalary: number;
            ptCommissionPercentage: number;
            standardAllowances: string | null;
            standardDeductions: string | null;
        } | null;
        documents: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            category: string;
            employeeId: string;
            version: number;
            fileUrl: string;
            fileSize: number;
            mimeType: string;
            fileName: string;
        }[];
        addresses: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            type: string;
            addressLine: string;
            city: string;
            state: string;
            country: string;
            postalCode: string;
        }[];
        emergencyContacts: {
            id: string;
            email: string | null;
            name: string;
            createdAt: Date;
            updatedAt: Date;
            mobile: string;
            employeeId: string;
            address: string | null;
            relationship: string;
        }[];
        notes: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            type: string;
            content: string;
            authorId: string;
        }[];
        statusHistory: {
            id: string;
            createdAt: Date;
            employeeId: string;
            oldStatus: string | null;
            newStatus: string;
            reason: string | null;
            changedById: string | null;
        }[];
        timeline: {
            id: string;
            createdAt: Date;
            description: string;
            employeeId: string;
            event: string;
        }[];
        manager: {
            id: string;
            firstName: string;
            lastName: string;
            employeeId: string;
        } | null;
        govDocs: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            aadhaarNumber: string | null;
            panNumber: string | null;
            employeeId: string;
            passport: string | null;
            drivingLicense: string | null;
        } | null;
        salaryInfo: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            upi: string | null;
            structure: string;
            basicSalary: number;
            allowances: number;
            bankName: string | null;
            accountNumber: string | null;
            ifscCode: string | null;
        } | null;
    } & {
        id: string;
        email: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string | null;
        firstName: string;
        lastName: string;
        mobile: string | null;
        status: string;
        profilePicture: string | null;
        gender: string | null;
        dateOfBirth: Date | null;
        bloodGroup: string | null;
        nationality: string | null;
        joiningDate: Date;
        maritalStatus: string | null;
        employeeId: string;
        departmentId: string | null;
        designationId: string | null;
        employmentTypeId: string | null;
        probationEnd: Date | null;
        confirmationDate: Date | null;
        managerId: string | null;
        workLocation: string | null;
        hashedPin: string | null;
    }>;
}
