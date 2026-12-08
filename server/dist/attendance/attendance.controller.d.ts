import { AttendanceService } from './attendance.service';
import { AttendanceAnalyticsService } from './attendance-analytics.service';
import { AttendanceReportsService } from './attendance-reports.service';
import { CheckInOutDto, UpdateSettingsDto, CreateCorrectionDto, UpdateCorrectionDto, AdminUpsertAttendanceDto } from './dto/attendance.dto';
declare class SelfCheckInOutDto {
    offlineTimestamp?: string;
    location?: string;
    device?: string;
}
export declare class AttendanceController {
    private readonly attendanceService;
    private readonly attendanceAnalyticsService;
    private readonly attendanceReportsService;
    constructor(attendanceService: AttendanceService, attendanceAnalyticsService: AttendanceAnalyticsService, attendanceReportsService: AttendanceReportsService);
    getDashboardAnalytics(date?: string): Promise<{
        presentToday: number;
        absentToday: number;
        pendingRequests: number;
        systemHealth: number;
        totalEmployees: number;
        presentCount: number;
        absentCount: number;
        lateCount: number;
        onBreakCount: number;
        clockedOutCount: number;
        onLeaveCount: number;
        holidayCount: number;
        weeklyOffCount: number;
        workingEmployees: number;
        avgWorkingHours: number;
        overtimeEmployees: number;
        pendingCorrections: number;
        shiftDistribution: {
            name: string;
            count: number;
            color: string;
        }[];
        attendances: ({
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
        })[];
    }>;
    getAttendanceTrend(startDate?: string, endDate?: string): Promise<{
        date: string;
        present: number;
        absent: number;
    }[]>;
    getPayrollSummary(month: string, year: string): Promise<({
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
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        employeeId: string;
        month: number;
        lateMinutes: number;
        year: number;
        workingDays: number;
        presentDays: number;
        absentDays: number;
        paidLeave: number;
        unpaidLeave: number;
        lateCount: number;
        overtimeHours: number;
        holidayWork: number;
        weeklyOffWork: number;
        breakHours: number;
        totalWorkingHrs: number;
        salaryDays: number;
    })[]>;
    getLateReports(startDate: string, endDate: string): Promise<({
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
    } & {
        id: string;
        createdAt: Date;
        employeeId: string;
        lateMinutes: number;
        attendanceId: string;
        graceApplied: number;
        penaltyApplied: boolean;
    })[]>;
    getOvertimeReports(startDate: string, endDate: string): Promise<({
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
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        status: string;
        employeeId: string;
        hours: number;
        attendanceId: string;
        approvedById: string | null;
    })[]>;
    getBreakReports(startDate: string, endDate: string): Promise<({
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
    } & {
        id: string;
        createdAt: Date;
        employeeId: string;
        startTime: Date;
        endTime: Date | null;
        duration: number;
        attendanceId: string;
        exceededBy: number;
    })[]>;
    getTimeline(employeeId: string, limit?: string): Promise<({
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
        } | null;
    } & {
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
    })[]>;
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
    selfClockIn(req: {
        user?: {
            id?: string;
        };
    }, data: SelfCheckInOutDto): Promise<{
        success: boolean;
        time: Date;
        type: string;
    }>;
    selfClockOut(req: {
        user?: {
            id?: string;
        };
    }, data: SelfCheckInOutDto): Promise<{
        success: boolean;
        time: Date;
        type: string;
    }>;
    selfStatus(req: {
        user?: {
            id?: string;
        };
    }): Promise<{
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
    getAttendance(search?: string, departmentId?: string, status?: string, startDate?: string, endDate?: string, page?: string, limit?: string): Promise<{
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
    getDailyReport(date?: string): Promise<{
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
    getWeeklyReport(startDate?: string): Promise<({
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
    getMonthlyReport(month?: string, year?: string): Promise<({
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
    requestCorrection(req: {
        user?: {
            id?: string;
        };
    }, data: CreateCorrectionDto): Promise<{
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
    adminUpsertRecord(req: {
        user?: {
            id?: string;
        };
    }, data: AdminUpsertAttendanceDto): Promise<{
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
    handleCorrection(id: string, req: {
        user?: {
            id?: string;
        };
    }, data: UpdateCorrectionDto): Promise<{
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
}
export {};
