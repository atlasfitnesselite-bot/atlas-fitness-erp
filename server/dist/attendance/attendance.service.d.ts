import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { CheckInOutDto, UpdateSettingsDto, CreateCorrectionDto, UpdateCorrectionDto, AdminUpsertAttendanceDto } from './dto/attendance.dto';
export declare class AttendanceService {
    private prisma;
    private eventsGateway;
    private notificationsService;
    constructor(prisma: PrismaService, eventsGateway: EventsGateway, notificationsService: NotificationsService);
    private resolveTimeZone;
    private getTzDateParts;
    private getTzOffsetMs;
    private createZonedDateTime;
    private parseDateTimeInput;
    private getLocalDateString;
    private getNormalizedDate;
    private evaluateClockIn;
    private evaluateClockOut;
    getSettings(): Promise<{
        id: string;
        timezone: string;
        dateFormat: string;
        createdAt: Date;
        updatedAt: Date;
        breakDuration: number;
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        officeStartTime: string;
        officeEndTime: string;
        graceTime: number;
        autoLogoutTime: number;
        deviceName: string;
        timeFormat: string;
    }>;
    updateSettings(data: UpdateSettingsDto): Promise<{
        id: string;
        timezone: string;
        dateFormat: string;
        createdAt: Date;
        updatedAt: Date;
        breakDuration: number;
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        officeStartTime: string;
        officeEndTime: string;
        graceTime: number;
        autoLogoutTime: number;
        deviceName: string;
        timeFormat: string;
    }>;
    private logEmployeeTimeline;
    getKioskEmployees(): Promise<{
        designation: {
            name: string;
        } | null;
        id: string;
        employeeId: string;
        firstName: string;
        lastName: string;
        profilePicture: string | null;
    }[]>;
    checkIn(data: CheckInOutDto): Promise<{
        success: boolean;
        employee: {
            id: string;
            employeeId: string;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            department: string | undefined;
            designation: string | undefined;
        };
        time: Date;
        type: string;
    }>;
    checkOut(data: CheckInOutDto): Promise<{
        success: boolean;
        employee: {
            id: string;
            employeeId: string;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            department: string | undefined;
            designation: string | undefined;
        };
        time: Date;
        type: string;
    }>;
    breakStart(data: CheckInOutDto): Promise<{
        success: boolean;
        employee: {
            id: string;
            employeeId: string;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            department: string | undefined;
            designation: string | undefined;
        };
        time: Date;
        type: string;
    }>;
    breakEnd(data: CheckInOutDto): Promise<{
        success: boolean;
        employee: {
            id: string;
            employeeId: string;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            department: string | undefined;
            designation: string | undefined;
        };
        time: Date;
        type: string;
    }>;
    selfClockIn(userId: string, data: any): Promise<{
        success: boolean;
        time: Date;
        type: string;
    }>;
    selfClockOut(userId: string, data: any): Promise<{
        success: boolean;
        time: Date;
        type: string;
    }>;
    selfStatus(userId: string): Promise<{
        status: string;
        attendance: null;
    } | {
        status: string;
        attendance: {
            overtime: number;
            earlyExit: boolean;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            status: string;
            date: Date;
            clockIn: Date | null;
            clockOut: Date | null;
            breakStart: Date | null;
            breakEnd: Date | null;
            workingHours: number;
            breakDuration: number;
            lateMinutes: number;
        };
    }>;
    getAttendanceRecords(query: {
        search?: string;
        departmentId?: string;
        status?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        total: number;
        items: ({
            employee: {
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
                designation: {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    name: string;
                    status: string;
                    description: string | null;
                    level: string | null;
                } | null;
            } & {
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
            corrections: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                reason: string;
                employeeId: string;
                status: string;
                type: string;
                correctedDate: Date;
                correctedTime: Date;
                attendanceId: string | null;
                requestedById: string;
                approvedById: string | null;
                originalTime: Date | null;
            }[];
        } & {
            overtime: number;
            earlyExit: boolean;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            status: string;
            date: Date;
            clockIn: Date | null;
            clockOut: Date | null;
            breakStart: Date | null;
            breakEnd: Date | null;
            workingHours: number;
            breakDuration: number;
            lateMinutes: number;
        })[];
        page: number;
        limit: number;
    }>;
    getEmployeeAttendance(employeeId: string): Promise<({
        corrections: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            reason: string;
            employeeId: string;
            status: string;
            type: string;
            correctedDate: Date;
            correctedTime: Date;
            attendanceId: string | null;
            requestedById: string;
            approvedById: string | null;
            originalTime: Date | null;
        }[];
        logs: {
            id: string;
            createdAt: Date;
            employeeId: string;
            device: string | null;
            type: string;
            method: string;
            location: string | null;
            timestamp: Date;
            attendanceId: string | null;
        }[];
    } & {
        overtime: number;
        earlyExit: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        status: string;
        date: Date;
        clockIn: Date | null;
        clockOut: Date | null;
        breakStart: Date | null;
        breakEnd: Date | null;
        workingHours: number;
        breakDuration: number;
        lateMinutes: number;
    })[]>;
    getDailyReport(dateStr?: string): Promise<{
        date: Date;
        totalEmployees: number;
        present: number;
        absent: number;
        late: number;
        onBreak: number;
        halfDay: number;
        attendancePercentage: number;
        items: ({
            employee: {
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
                designation: {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    name: string;
                    status: string;
                    description: string | null;
                    level: string | null;
                } | null;
            } & {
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
        } & {
            overtime: number;
            earlyExit: boolean;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            employeeId: string;
            status: string;
            date: Date;
            clockIn: Date | null;
            clockOut: Date | null;
            breakStart: Date | null;
            breakEnd: Date | null;
            workingHours: number;
            breakDuration: number;
            lateMinutes: number;
        })[];
    }>;
    getWeeklyReport(startDateStr?: string): Promise<({
        employee: {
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
    } & {
        overtime: number;
        earlyExit: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        status: string;
        date: Date;
        clockIn: Date | null;
        clockOut: Date | null;
        breakStart: Date | null;
        breakEnd: Date | null;
        workingHours: number;
        breakDuration: number;
        lateMinutes: number;
    })[]>;
    getMonthlyReport(month?: number, year?: number): Promise<({
        employee: {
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
            designation: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                status: string;
                description: string | null;
                level: string | null;
            } | null;
        } & {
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
    } & {
        overtime: number;
        earlyExit: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        status: string;
        date: Date;
        clockIn: Date | null;
        clockOut: Date | null;
        breakStart: Date | null;
        breakEnd: Date | null;
        workingHours: number;
        breakDuration: number;
        lateMinutes: number;
    })[]>;
    getCorrections(status?: string): Promise<({
        employee: {
            id: string;
            employeeId: string;
            firstName: string;
            lastName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        reason: string;
        employeeId: string;
        status: string;
        type: string;
        correctedDate: Date;
        correctedTime: Date;
        attendanceId: string | null;
        requestedById: string;
        approvedById: string | null;
        originalTime: Date | null;
    })[]>;
    createCorrection(requestedById: string, data: CreateCorrectionDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        reason: string;
        employeeId: string;
        status: string;
        type: string;
        correctedDate: Date;
        correctedTime: Date;
        attendanceId: string | null;
        requestedById: string;
        approvedById: string | null;
        originalTime: Date | null;
    }>;
    handleCorrectionApproval(id: string, approvedById: string, data: UpdateCorrectionDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        reason: string;
        employeeId: string;
        status: string;
        type: string;
        correctedDate: Date;
        correctedTime: Date;
        attendanceId: string | null;
        requestedById: string;
        approvedById: string | null;
        originalTime: Date | null;
    }>;
    adminUpsertRecord(adminUserId: string, data: AdminUpsertAttendanceDto): Promise<{
        employee: {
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
            designation: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                status: string;
                description: string | null;
                level: string | null;
            } | null;
        } & {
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
    } & {
        overtime: number;
        earlyExit: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        status: string;
        date: Date;
        clockIn: Date | null;
        clockOut: Date | null;
        breakStart: Date | null;
        breakEnd: Date | null;
        workingHours: number;
        breakDuration: number;
        lateMinutes: number;
    }>;
}
