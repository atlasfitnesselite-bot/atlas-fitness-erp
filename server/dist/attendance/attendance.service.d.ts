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
        createdAt: Date;
        updatedAt: Date;
        breakDuration: number;
        timezone: string;
        dateFormat: string;
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        officeStartTime: string;
        officeEndTime: string;
        graceTime: number;
        autoLogoutTime: number;
        deviceName: string;
        timeFormat: string;
        weeklyOffDay: string;
    }>;
    updateSettings(data: UpdateSettingsDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        breakDuration: number;
        timezone: string;
        dateFormat: string;
        lateThreshold: number;
        minWorkingHours: number;
        maxWorkingHours: number;
        officeStartTime: string;
        officeEndTime: string;
        graceTime: number;
        autoLogoutTime: number;
        deviceName: string;
        timeFormat: string;
        weeklyOffDay: string;
    }>;
    private logEmployeeTimeline;
    getKioskEmployees(): Promise<{
        designation: {
            name: string;
        } | null;
        id: string;
        firstName: string;
        lastName: string;
        profilePicture: string | null;
        employeeId: string;
    }[]>;
    getKioskTodayStatus(): Promise<{
        todayDate: string;
        weekday: string;
        weeklyOffDay: string;
        isWeeklyOff: boolean;
        isHoliday: boolean;
        holidayName: string | null;
        isOffDay: boolean;
    }>;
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
            };
            corrections: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: string;
                employeeId: string;
                reason: string;
                type: string;
                attendanceId: string | null;
                requestedById: string;
                approvedById: string | null;
                correctedDate: Date;
                originalTime: Date | null;
                correctedTime: Date;
            }[];
        } & {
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
        })[];
        page: number;
        limit: number;
    }>;
    getEmployeeAttendance(employeeId: string): Promise<({
        corrections: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            employeeId: string;
            reason: string;
            type: string;
            attendanceId: string | null;
            requestedById: string;
            approvedById: string | null;
            correctedDate: Date;
            originalTime: Date | null;
            correctedTime: Date;
        }[];
        logs: {
            id: string;
            createdAt: Date;
            employeeId: string;
            timestamp: Date;
            method: string;
            type: string;
            device: string | null;
            attendanceId: string | null;
            location: string | null;
            photoUrl: string | null;
        }[];
    } & {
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
            };
        } & {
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
        })[];
    }>;
    getWeeklyReport(startDateStr?: string): Promise<({
        employee: {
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
    } & {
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
    })[]>;
    getMonthlyReport(month?: number, year?: number): Promise<({
        employee: {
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
        };
    } & {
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
    })[]>;
    getCorrections(status?: string): Promise<({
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
        status: string;
        employeeId: string;
        reason: string;
        type: string;
        attendanceId: string | null;
        requestedById: string;
        approvedById: string | null;
        correctedDate: Date;
        originalTime: Date | null;
        correctedTime: Date;
    })[]>;
    createCorrection(requestedById: string, data: CreateCorrectionDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        type: string;
        attendanceId: string | null;
        requestedById: string;
        approvedById: string | null;
        correctedDate: Date;
        originalTime: Date | null;
        correctedTime: Date;
    }>;
    handleCorrectionApproval(id: string, approvedById: string, data: UpdateCorrectionDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        reason: string;
        type: string;
        attendanceId: string | null;
        requestedById: string;
        approvedById: string | null;
        correctedDate: Date;
        originalTime: Date | null;
        correctedTime: Date;
    }>;
    adminUpsertRecord(adminUserId: string, data: AdminUpsertAttendanceDto): Promise<{
        employee: {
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
        };
    } & {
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
    }>;
}
