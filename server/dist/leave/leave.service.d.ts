import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveTypeDto, UpdateLeaveTypeDto, CreateLeaveRequestDto, ApproveLeaveRequestDto, CreateHolidayDto, UpdateHolidayDto, AdjustLeaveBalanceDto } from './dto/leave.dto';
export declare class LeaveService {
    private prisma;
    constructor(prisma: PrismaService);
    onModuleInit(): Promise<void>;
    private seedDefaultLeaveTypes;
    getLeaveTypes(): Promise<{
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
    }[]>;
    getLeaveTypeById(id: string): Promise<{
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
    }>;
    createLeaveType(dto: CreateLeaveTypeDto): Promise<{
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
    }>;
    updateLeaveType(id: string, dto: UpdateLeaveTypeDto): Promise<{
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
    }>;
    deleteLeaveType(id: string): Promise<{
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
    }>;
    getLeaveBalances(employeeId?: string, year?: number): Promise<({
        employee: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
            employeeId: string;
        };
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
    adjustLeaveBalance(dto: AdjustLeaveBalanceDto): Promise<{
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
    }>;
    getLeaveRequests(status?: string, employeeId?: string): Promise<({
        employee: {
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
        };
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
        approvals: ({
            manager: {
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
            } | null;
        } & {
            id: string;
            createdAt: Date;
            status: string;
            managerId: string | null;
            comments: string | null;
            leaveRequestId: string;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        leaveTypeId: string;
        fromDate: Date;
        toDate: Date;
        isHalfDay: boolean;
        attachmentUrl: string | null;
    })[]>;
    createLeaveRequest(dto: CreateLeaveRequestDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        leaveTypeId: string;
        fromDate: Date;
        toDate: Date;
        isHalfDay: boolean;
        attachmentUrl: string | null;
    }>;
    approveLeaveRequest(id: string, dto: ApproveLeaveRequestDto): Promise<{
        message: string;
    }>;
    cancelLeaveRequest(id: string): Promise<{
        message: string;
    }>;
    getHolidays(year?: number): Promise<({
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
    } & {
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        departmentId: string | null;
        date: Date;
    })[]>;
    createHoliday(dto: CreateHolidayDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        departmentId: string | null;
        date: Date;
    }>;
    updateHoliday(id: string, dto: UpdateHolidayDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        departmentId: string | null;
        date: Date;
    }>;
    deleteHoliday(id: string): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        status: string;
        departmentId: string | null;
        date: Date;
    }>;
    getLeaveDashboardStats(): Promise<{
        totalRequests: number;
        pendingApprovals: number;
        approvedLeaves: number;
        employeesOnLeave: number;
    }>;
}
