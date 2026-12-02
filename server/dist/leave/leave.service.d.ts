import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveTypeDto, UpdateLeaveTypeDto, CreateLeaveRequestDto, ApproveLeaveRequestDto, CreateHolidayDto, UpdateHolidayDto, AdjustLeaveBalanceDto } from './dto/leave.dto';
export declare class LeaveService {
    private prisma;
    constructor(prisma: PrismaService);
    onModuleInit(): Promise<void>;
    private seedDefaultLeaveTypes;
    getLeaveTypes(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        description: string | null;
        code: string;
        isPaid: boolean;
        maxDaysPerYear: number;
        carryForwardAllowed: boolean;
        encashmentAllowed: boolean;
        requiresApproval: boolean;
    }[]>;
    getLeaveTypeById(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        description: string | null;
        code: string;
        isPaid: boolean;
        maxDaysPerYear: number;
        carryForwardAllowed: boolean;
        encashmentAllowed: boolean;
        requiresApproval: boolean;
    }>;
    createLeaveType(dto: CreateLeaveTypeDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        description: string | null;
        code: string;
        isPaid: boolean;
        maxDaysPerYear: number;
        carryForwardAllowed: boolean;
        encashmentAllowed: boolean;
        requiresApproval: boolean;
    }>;
    updateLeaveType(id: string, dto: UpdateLeaveTypeDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        description: string | null;
        code: string;
        isPaid: boolean;
        maxDaysPerYear: number;
        carryForwardAllowed: boolean;
        encashmentAllowed: boolean;
        requiresApproval: boolean;
    }>;
    deleteLeaveType(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        status: string;
        description: string | null;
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
            employeeId: string;
            firstName: string;
            lastName: string;
            mobile: string | null;
        };
        leaveType: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            status: string;
            description: string | null;
            code: string;
            isPaid: boolean;
            maxDaysPerYear: number;
            carryForwardAllowed: boolean;
            encashmentAllowed: boolean;
            requiresApproval: boolean;
        };
    } & {
        year: number;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        leaveTypeId: string;
        allocated: number;
        used: number;
        carriedForward: number;
        balance: number;
    })[]>;
    adjustLeaveBalance(dto: AdjustLeaveBalanceDto): Promise<{
        year: number;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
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
            userId: string | null;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            gender: string | null;
            dateOfBirth: Date | null;
            bloodGroup: string | null;
            maritalStatus: string | null;
            nationality: string | null;
            mobile: string | null;
            departmentId: string | null;
            designationId: string | null;
            employmentTypeId: string | null;
            joiningDate: Date;
            probationEnd: Date | null;
            confirmationDate: Date | null;
            managerId: string | null;
            workLocation: string | null;
            status: string;
            hashedPin: string | null;
        };
        leaveType: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            status: string;
            description: string | null;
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
                userId: string | null;
                createdAt: Date;
                updatedAt: Date;
                employeeId: string;
                firstName: string;
                lastName: string;
                profilePicture: string | null;
                gender: string | null;
                dateOfBirth: Date | null;
                bloodGroup: string | null;
                maritalStatus: string | null;
                nationality: string | null;
                mobile: string | null;
                departmentId: string | null;
                designationId: string | null;
                employmentTypeId: string | null;
                joiningDate: Date;
                probationEnd: Date | null;
                confirmationDate: Date | null;
                managerId: string | null;
                workLocation: string | null;
                status: string;
                hashedPin: string | null;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            managerId: string | null;
            status: string;
            leaveRequestId: string;
            comments: string | null;
        })[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        reason: string;
        employeeId: string;
        status: string;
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
        reason: string;
        employeeId: string;
        status: string;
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
            createdAt: Date;
            updatedAt: Date;
            name: string;
            managerId: string | null;
            status: string;
            description: string | null;
            code: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        departmentId: string | null;
        status: string;
        description: string | null;
        date: Date;
    })[]>;
    createHoliday(dto: CreateHolidayDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        departmentId: string | null;
        status: string;
        description: string | null;
        date: Date;
    }>;
    updateHoliday(id: string, dto: UpdateHolidayDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        departmentId: string | null;
        status: string;
        description: string | null;
        date: Date;
    }>;
    deleteHoliday(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        departmentId: string | null;
        status: string;
        description: string | null;
        date: Date;
    }>;
    getLeaveDashboardStats(): Promise<{
        totalRequests: number;
        pendingApprovals: number;
        approvedLeaves: number;
        employeesOnLeave: number;
    }>;
}
