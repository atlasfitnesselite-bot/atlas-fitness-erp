import { ShiftService } from './shift.service';
import { CreateShiftDto, UpdateShiftDto, CreateShiftAssignmentDto, UpdateShiftAssignmentDto, CreateShiftRotationDto, CreateShiftRequestDto, ApproveShiftRequestDto, CreateWeeklyOffDto, CreateShiftExceptionDto } from './dto/shift.dto';
export declare class ShiftController {
    private readonly shiftService;
    constructor(shiftService: ShiftService);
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
    getCalendar(year: string, month: string): Promise<({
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
    getHistory(): Promise<{
        id: string;
        createdAt: Date;
        action: string;
        details: string;
        performedById: string | null;
    }[]>;
    findAll(status?: string, type?: string, search?: string): Promise<({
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
        color: string;
        gracePeriod: number;
        lateThreshold: number;
        earlyExitThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        overtimeEligibility: boolean;
    })[]>;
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
        color: string;
        gracePeriod: number;
        lateThreshold: number;
        earlyExitThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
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
        color: string;
        gracePeriod: number;
        lateThreshold: number;
        earlyExitThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        overtimeEligibility: boolean;
    }>;
    remove(id: string): Promise<{
        message: string;
    }>;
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
    bulkAssign(dto: CreateShiftAssignmentDto): Promise<{
        employeeId: string;
        status: string;
    }[]>;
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
    getRequests(status?: string, employeeId?: string, req?: any): Promise<({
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
    createRequest(dto: CreateShiftRequestDto, req: {
        user: {
            id: string;
        };
    }): Promise<{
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
    approveRequest(id: string, dto: ApproveShiftRequestDto, req: {
        user: {
            id?: string;
            sub?: string;
        };
    }): Promise<{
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
    rejectRequest(id: string, dto: ApproveShiftRequestDto, req: {
        user: {
            id?: string;
            sub?: string;
        };
    }): Promise<{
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
        color: string;
        gracePeriod: number;
        lateThreshold: number;
        earlyExitThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        overtimeEligibility: boolean;
    }>;
}
