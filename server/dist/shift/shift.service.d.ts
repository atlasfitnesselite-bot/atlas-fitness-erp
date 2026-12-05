import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateShiftDto, UpdateShiftDto, CreateShiftAssignmentDto, UpdateShiftAssignmentDto, CreateShiftRotationDto, CreateShiftRequestDto, ApproveShiftRequestDto, CreateWeeklyOffDto, CreateShiftExceptionDto } from './dto/shift.dto';
export declare class ShiftService {
    private prisma;
    private notificationsService;
    constructor(prisma: PrismaService, notificationsService: NotificationsService);
    seedDefaultShifts(): Promise<void>;
    findAll(query: {
        status?: string;
        type?: string;
        search?: string;
    }): Promise<({
        _count: {
            assignments: number;
        };
    } & {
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
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        color: string;
        gracePeriod: number;
        earlyExitThreshold: number;
        overtimeEligibility: boolean;
    })[]>;
    findOne(id: string): Promise<{
        assignments: ({
            employee: {
                id: string;
                firstName: string;
                lastName: string;
                employeeId: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            startDate: Date;
            endDate: Date | null;
            shiftId: string;
        })[];
    } & {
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
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        color: string;
        gracePeriod: number;
        earlyExitThreshold: number;
        overtimeEligibility: boolean;
    }>;
    create(dto: CreateShiftDto): Promise<{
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
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        color: string;
        gracePeriod: number;
        earlyExitThreshold: number;
        overtimeEligibility: boolean;
    }>;
    update(id: string, dto: UpdateShiftDto): Promise<{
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
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        color: string;
        gracePeriod: number;
        earlyExitThreshold: number;
        overtimeEligibility: boolean;
    }>;
    remove(id: string): Promise<{
        message: string;
    }>;
    bulkAssign(dto: CreateShiftAssignmentDto): Promise<{
        employeeId: string;
        status: string;
    }[]>;
    getAllAssignments(): Promise<({
        employee: {
            id: string;
            firstName: string;
            lastName: string;
            employeeId: string;
        };
        shift: {
            id: string;
            name: string;
            type: string;
            color: string;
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
    updateAssignment(id: string, dto: UpdateShiftAssignmentDto): Promise<{
        employee: {
            id: string;
            userId: string | null;
            firstName: string;
            lastName: string;
            employeeId: string;
        };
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
            lateThreshold: number;
            minWorkingHours: number;
            maxWorkingHours: number;
            color: string;
            gracePeriod: number;
            earlyExitThreshold: number;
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
    }>;
    removeAssignment(id: string): Promise<{
        message: string;
    }>;
    getAssignmentsByEmployee(employeeId: string): Promise<({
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
            lateThreshold: number;
            minWorkingHours: number;
            maxWorkingHours: number;
            color: string;
            gracePeriod: number;
            earlyExitThreshold: number;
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
    getRotations(): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        startDate: Date;
        employeeIds: string;
        frequency: string;
        rotationCycle: number;
        shiftSequence: string;
        nextRotationDate: Date;
    }[]>;
    createRotation(dto: CreateShiftRotationDto): Promise<{
        id: string;
        name: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        startDate: Date;
        employeeIds: string;
        frequency: string;
        rotationCycle: number;
        shiftSequence: string;
        nextRotationDate: Date;
    }>;
    getRequests(query: {
        status?: string;
        employeeId?: string;
    }, user?: any): Promise<({
        employee: {
            id: string;
            firstName: string;
            lastName: string;
            employeeId: string;
        };
        currentShift: {
            id: string;
            name: string;
            color: string;
        } | null;
        requestedShift: {
            id: string;
            name: string;
            color: string;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        type: string;
        approvedById: string | null;
        requestedShiftId: string | null;
        currentShiftId: string | null;
        targetDate: Date;
        targetEmployeeId: string | null;
        managerComment: string | null;
    })[]>;
    createRequest(userId: string, dto: CreateShiftRequestDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        type: string;
        approvedById: string | null;
        requestedShiftId: string | null;
        currentShiftId: string | null;
        targetDate: Date;
        targetEmployeeId: string | null;
        managerComment: string | null;
    }>;
    approveRequest(id: string, approverId: string, dto: ApproveShiftRequestDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        type: string;
        approvedById: string | null;
        requestedShiftId: string | null;
        currentShiftId: string | null;
        targetDate: Date;
        targetEmployeeId: string | null;
        managerComment: string | null;
    }>;
    rejectRequest(id: string, approverId: string, dto: ApproveShiftRequestDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        type: string;
        approvedById: string | null;
        requestedShiftId: string | null;
        currentShiftId: string | null;
        targetDate: Date;
        targetEmployeeId: string | null;
        managerComment: string | null;
    }>;
    createWeeklyOff(dto: CreateWeeklyOffDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string | null;
        departmentId: string | null;
        days: string;
    }>;
    createException(dto: CreateShiftExceptionDto): Promise<{
        id: string;
        createdAt: Date;
        employeeId: string | null;
        date: Date;
        reason: string;
        type: string;
        shiftId: string | null;
    }>;
    getHistory(): Promise<{
        id: string;
        createdAt: Date;
        action: string;
        details: string;
        performedById: string | null;
    }[]>;
    getDashboard(): Promise<{
        totalShifts: number;
        totalAssignments: number;
        assignedEmployees: number;
        unassignedEmployees: number;
        pendingRequests: number;
        shiftDistribution: {
            id: string;
            name: string;
            color: string;
            count: number;
        }[];
        recentHistory: {
            id: string;
            createdAt: Date;
            action: string;
            details: string;
            performedById: string | null;
        }[];
    }>;
    getCalendar(year: number, month: number): Promise<({
        employee: {
            id: string;
            firstName: string;
            lastName: string;
            employeeId: string;
            attendances: {
                status: string;
                date: Date;
                lateMinutes: number;
            }[];
        };
        shift: {
            id: string;
            name: string;
            startTime: string;
            endTime: string;
            type: string;
            color: string;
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
}
