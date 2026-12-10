import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EventsGateway } from '../events/events.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CheckInOutDto,
  UpdateSettingsDto,
  CreateCorrectionDto,
  UpdateCorrectionDto,
  AdminUpsertAttendanceDto,
} from './dto/attendance.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AttendanceService {
  constructor(
    private prisma: PrismaService,
    private eventsGateway: EventsGateway,
    private notificationsService: NotificationsService,
  ) {}

  private resolveTimeZone(tz?: string | null): string {
    const trimmed = (tz || '').trim();
    if (!trimmed || trimmed.toUpperCase() === 'UTC' || trimmed.toUpperCase() === 'IST') {
      return 'Asia/Kolkata';
    }
    return trimmed;
  }

  private getTzDateParts(date: Date, timeZone: string) {
    let fmt: Intl.DateTimeFormat;
    try {
      fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch {
      fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    }
    const parts: Record<string, string> = {};
    for (const p of fmt.formatToParts(date)) {
      if (p.type !== 'literal') parts[p.type] = p.value;
    }
    const hourNum = Number(parts.hour === '24' ? '0' : parts.hour);
    return {
      year: Number(parts.year),
      month: Number(parts.month),
      day: Number(parts.day),
      hour: hourNum,
      minute: Number(parts.minute),
      second: Number(parts.second),
      dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    };
  }

  private getTzOffsetMs(date: Date, timeZone: string): number {
    const p = this.getTzDateParts(date, timeZone);
    const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const utcSec = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
    );
    return asUtc - utcSec;
  }

  private createZonedDateTime(dateStr: string, hhmm: string, timeZone: string): Date {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = (hhmm || '09:00').split(':').map(Number);
    const approxUtc = new Date(Date.UTC(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0));
    const offsetMs = this.getTzOffsetMs(approxUtc, timeZone);
    return new Date(approxUtc.getTime() - offsetMs);
  }

  private parseDateTimeInput(dateStr: string, val: string, timeZone: string): Date {
    const trimmed = val.trim();
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)) {
      return this.createZonedDateTime(dateStr, trimmed, timeZone);
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid time value: ${val}`);
    }
    return parsed;
  }

  // Helper: Normalize Date to YYYY-MM-DD 00:00:00 UTC in gym timezone
  private getLocalDateString(date: Date = new Date(), timeZone = 'Asia/Kolkata'): string {
    return this.getTzDateParts(date, timeZone).dateStr;
  }

  private getNormalizedDate(date: Date = new Date(), timeZone = 'Asia/Kolkata'): Date {
    const localStr = this.getLocalDateString(date, timeZone);
    return new Date(`${localStr}T00:00:00.000Z`);
  }

  private evaluateClockIn(clockInTime: Date, settings: any) {
    const tz = this.resolveTimeZone(settings?.timezone);
    const dateStr = this.getLocalDateString(clockInTime, tz);
    const officeStart = this.createZonedDateTime(dateStr, settings?.officeStartTime || '09:00', tz);
    const graceLimit = new Date(officeStart.getTime() + Number(settings?.graceTime ?? 15) * 60 * 1000);

    if (clockInTime > graceLimit) {
      return {
        status: 'LATE',
        lateMinutes: Math.max(0, Math.round((clockInTime.getTime() - officeStart.getTime()) / 60000)),
      };
    }
    return { status: 'PRESENT', lateMinutes: 0 };
  }

  private evaluateClockOut(
    clockInTime: Date,
    clockOutTime: Date,
    breakDuration: number,
    currentStatus: string,
    settings: any,
  ) {
    const tz = this.resolveTimeZone(settings?.timezone);
    const dateStr = this.getLocalDateString(clockOutTime, tz);
    const totalDurationHrs = (clockOutTime.getTime() - clockInTime.getTime()) / (1000 * 60 * 60);
    const workingHours = Math.max(0, Number((totalDurationHrs - (breakDuration || 0)).toFixed(2)));
    const officeStart = this.createZonedDateTime(dateStr, settings?.officeStartTime || '09:00', tz);
    const officeEnd = this.createZonedDateTime(dateStr, settings?.officeEndTime || '17:00', tz);
    const shiftHrs = Math.max(1, (officeEnd.getTime() - officeStart.getTime()) / (1000 * 60 * 60));
    const overtime = workingHours > shiftHrs ? Number((workingHours - shiftHrs).toFixed(2)) : 0;
    const earlyExit = clockOutTime < officeEnd;
    const minHours = Number(settings?.minWorkingHours ?? 4);
    const status = workingHours < minHours ? 'HALF_DAY' : (currentStatus || 'PRESENT');

    return { workingHours, overtime, earlyExit, status };
  }

  // Get or Create default settings
  async getSettings() {
    let settings = await this.prisma.attendanceSettings.findFirst();
    if (!settings) {
      settings = await this.prisma.attendanceSettings.create({
        data: {
          officeStartTime: '09:00',
          officeEndTime: '17:00',
          graceTime: 15,
          lateThreshold: 30,
          breakDuration: 45,
          minWorkingHours: 4.0,
          maxWorkingHours: 12.0,
          autoLogoutTime: 10,
          deviceName: 'Reception Tablet',
          timezone: 'UTC',
          dateFormat: 'YYYY-MM-DD',
          timeFormat: 'HH:mm',
        },
      });
    }
    return settings;
  }

  async updateSettings(data: UpdateSettingsDto) {
    const current = await this.getSettings();
    return this.prisma.attendanceSettings.update({
      where: { id: current.id },
      data,
    });
  }

  // Helper: Log timeline event for employee
  private async logEmployeeTimeline(
    employeeId: string,
    event: string,
    description: string,
  ) {
    await this.prisma.employeeTimeline.create({
      data: {
        employeeId,
        event,
        description,
      },
    });
  }

  // --- Attendance Kiosk Actions ---

  async getKioskEmployees() {
    return this.prisma.employee.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        profilePicture: true,
        designation: {
          select: { name: true },
        },
      },
      orderBy: { firstName: 'asc' },
    });
  }

  async getKioskTodayStatus() {
    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const now = new Date();
    const todayDate = this.getNormalizedDate(now, tz);
    const parts = this.getTzDateParts(now, tz);
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'long',
    })
      .format(now)
      .toUpperCase();
    const weeklyOffDay = (settings.weeklyOffDay || 'SUNDAY').toUpperCase();
    const isWeeklyOff = weeklyOffDay !== 'NONE' && weekday === weeklyOffDay;

    const startOfToday = new Date(
      Date.UTC(parts.year, parts.month - 1, parts.day, 0, 0, 0),
    );
    const endOfToday = new Date(
      Date.UTC(parts.year, parts.month - 1, parts.day, 23, 59, 59, 999),
    );
    const holiday = await this.prisma.holiday.findFirst({
      where: {
        date: { gte: startOfToday, lte: endOfToday },
      },
    });

    return {
      todayDate: todayDate.toISOString().split('T')[0],
      weekday,
      weeklyOffDay,
      isWeeklyOff,
      isHoliday: Boolean(holiday),
      holidayName: holiday?.name || null,
      isOffDay: isWeeklyOff || Boolean(holiday),
    };
  }

  // Check In
  async checkIn(data: CheckInOutDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { employeeId: data.employeeId },
      include: { department: true, designation: true },
    });

    if (!employee || !employee.hashedPin) {
      throw new BadRequestException('Employee Not Found or PIN not set');
    }

    const isPinValid = await bcrypt.compare(data.pin, employee.hashedPin);
    if (!isPinValid) {
      throw new BadRequestException('Wrong PIN');
    }

    if (employee.status !== 'ACTIVE') {
      throw new BadRequestException('Employee status is inactive');
    }

    const now = data.offlineTimestamp
      ? new Date(data.offlineTimestamp)
      : new Date();
    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const todayDate = this.getNormalizedDate(now, tz);
    const existing = await this.prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: todayDate,
        },
      },
    });

    if (existing && existing.clockIn) {
      throw new BadRequestException('Already Checked In');
    }

    const { status, lateMinutes } = this.evaluateClockIn(now, settings);

    if (status === 'LATE') {
      // Notify managers about late staff
      this.notificationsService.broadcastToRole({
        title: 'Staff Late',
        message: `${employee.firstName} ${employee.lastName} is late by ${lateMinutes} mins.`,
        type: 'WARNING',
        targetRole: 'MANAGER',
      }).catch(console.error);
    }

    // Save Attendance
    const attendance = await this.prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: todayDate,
        },
      },
      update: {
        clockIn: now,
        status,
        lateMinutes,
        ...(data.photoUrl ? { clockInPhoto: data.photoUrl } : {}),
      },
      create: {
        employeeId: employee.id,
        date: todayDate,
        clockIn: now,
        status,
        lateMinutes,
        ...(data.photoUrl ? { clockInPhoto: data.photoUrl } : {}),
      },
    });

    // Create log
    await this.prisma.attendanceLog.create({
      data: {
        employeeId: employee.id,
        attendanceId: attendance.id,
        type: 'CLOCK_IN',
        method: data.method || 'PIN',
        device: data.device || settings.deviceName,
        location: data.location || 'Reception',
        ...(data.photoUrl ? { photoUrl: data.photoUrl } : {}),
      },
    });

    await this.logEmployeeTimeline(
      employee.id,
      'Clocked In',
      `Clocked in at ${now.toLocaleTimeString()} via Kiosk mode. Status: ${status}`,
    );

    this.eventsGateway.server.emit('attendance_update', { type: 'CLOCK_IN', name: employee.firstName });

    return {
      success: true,
      employee: {
        id: employee.id,
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        profilePicture: employee.profilePicture,
        department: employee.department?.name,
        designation: employee.designation?.name,
      },
      time: now,
      type: 'CLOCK_IN',
    };
  }

  // Check Out
  async checkOut(data: CheckInOutDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { employeeId: data.employeeId },
      include: { department: true, designation: true },
    });

    if (!employee || !employee.hashedPin) {
      throw new BadRequestException('Employee Not Found or PIN not set');
    }

    const isPinValid = await bcrypt.compare(data.pin, employee.hashedPin);
    if (!isPinValid) {
      throw new BadRequestException('Wrong PIN');
    }

    const now = data.offlineTimestamp
      ? new Date(data.offlineTimestamp)
      : new Date();
    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const todayDate = this.getNormalizedDate(now, tz);
    const attendance = await this.prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: todayDate,
        },
      },
    });

    if (!attendance || !attendance.clockIn) {
      throw new BadRequestException('Clock Out without Clock In');
    }

    if (attendance.clockOut) {
      throw new BadRequestException('Already Checked Out');
    }

    if (attendance.breakStart && !attendance.breakEnd) {
      throw new BadRequestException('Clock Out during active break');
    }

    const {
      workingHours: finalWorkingHours,
      overtime,
      earlyExit,
      status: computedOutStatus,
    } = this.evaluateClockOut(
      attendance.clockIn,
      now,
      attendance.breakDuration,
      attendance.status,
      settings,
    );

    // Update Attendance
    await this.prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        clockOut: now,
        workingHours: finalWorkingHours,
        overtime,
        earlyExit,
        status: computedOutStatus,
        ...(data.photoUrl ? { clockOutPhoto: data.photoUrl } : {}),
      },
    });

    // Create log
    await this.prisma.attendanceLog.create({
      data: {
        employeeId: employee.id,
        attendanceId: attendance.id,
        type: 'CLOCK_OUT',
        method: data.method || 'PIN',
        device: data.device || settings.deviceName,
        location: data.location || 'Reception',
        ...(data.photoUrl ? { photoUrl: data.photoUrl } : {}),
      },
    });

    await this.logEmployeeTimeline(
      employee.id,
      'Clocked Out',
      `Clocked out at ${now.toLocaleTimeString()} via Kiosk mode. Working hours: ${finalWorkingHours.toFixed(2)}`,
    );

    this.eventsGateway.server.emit('attendance_update', { type: 'CLOCK_OUT', name: employee.firstName });

    return {
      success: true,
      employee: {
        id: employee.id,
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        profilePicture: employee.profilePicture,
        department: employee.department?.name,
        designation: employee.designation?.name,
      },
      time: now,
      type: 'CLOCK_OUT',
    };
  }

  // Break Start
  async breakStart(data: CheckInOutDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { employeeId: data.employeeId },
      include: { department: true, designation: true },
    });

    if (!employee || !employee.hashedPin) {
      throw new BadRequestException('Employee Not Found or PIN not set');
    }

    const isPinValid = await bcrypt.compare(data.pin, employee.hashedPin);
    if (!isPinValid) {
      throw new BadRequestException('Wrong PIN');
    }

    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const todayDate = this.getNormalizedDate(new Date(), tz);
    const attendance = await this.prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: todayDate,
        },
      },
    });

    if (!attendance || !attendance.clockIn) {
      throw new BadRequestException('Clock In required before break');
    }

    if (attendance.breakStart && !attendance.breakEnd) {
      throw new BadRequestException('Break Already Started');
    }

    const now = data.offlineTimestamp
      ? new Date(data.offlineTimestamp)
      : new Date();

    await this.prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        breakStart: now,
        breakEnd: null, // Clear previous breakEnd to start a new break log
        status: 'ON_BREAK',
      },
    });

    await this.prisma.attendanceLog.create({
      data: {
        employeeId: employee.id,
        attendanceId: attendance.id,
        type: 'BREAK_START',
        method: data.method || 'PIN',
        device: data.device || settings.deviceName,
        location: data.location || 'Reception',
      },
    });

    await this.logEmployeeTimeline(
      employee.id,
      'Break Started',
      `Started break at ${now.toLocaleTimeString()}`,
    );

    return {
      success: true,
      employee: {
        id: employee.id,
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        profilePicture: employee.profilePicture,
        department: employee.department?.name,
        designation: employee.designation?.name,
      },
      time: now,
      type: 'BREAK_START',
    };
  }

  // Break End
  async breakEnd(data: CheckInOutDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { employeeId: data.employeeId },
      include: { department: true, designation: true },
    });

    if (!employee || !employee.hashedPin) {
      throw new BadRequestException('Employee Not Found or PIN not set');
    }

    const isPinValid = await bcrypt.compare(data.pin, employee.hashedPin);
    if (!isPinValid) {
      throw new BadRequestException('Wrong PIN');
    }

    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const todayDate = this.getNormalizedDate(new Date(), tz);
    const attendance = await this.prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: todayDate,
        },
      },
    });

    if (!attendance || !attendance.breakStart) {
      throw new BadRequestException('Break End before Break Start');
    }

    if (attendance.breakEnd) {
      throw new BadRequestException('Break Already Ended');
    }

    const now = data.offlineTimestamp
      ? new Date(data.offlineTimestamp)
      : new Date();

    const currentBreakHrs =
      (now.getTime() - attendance.breakStart.getTime()) / (1000 * 60 * 60);
    const cumulativeBreakDuration = attendance.breakDuration + currentBreakHrs;

    await this.prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        breakEnd: now,
        breakDuration: cumulativeBreakDuration,
        status: attendance.lateMinutes > 0 ? 'LATE' : 'PRESENT',
      },
    });

    await this.prisma.attendanceLog.create({
      data: {
        employeeId: employee.id,
        attendanceId: attendance.id,
        type: 'BREAK_END',
        method: data.method || 'PIN',
        device: data.device || settings.deviceName,
        location: data.location || 'Reception',
      },
    });

    await this.logEmployeeTimeline(
      employee.id,
      'Break Ended',
      `Ended break at ${now.toLocaleTimeString()}. Break duration added: ${(currentBreakHrs * 60).toFixed(0)} mins`,
    );

    return {
      success: true,
      employee: {
        id: employee.id,
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        profilePicture: employee.profilePicture,
        department: employee.department?.name,
        designation: employee.designation?.name,
      },
      time: now,
      type: 'BREAK_END',
    };
  }
  // --- Self-Service Attendance Actions ---
  
  async selfClockIn(userId: string, data: any) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
      include: { department: true, designation: true },
    });

    if (!employee) throw new BadRequestException('Employee record not found for this user');
    if (employee.status !== 'ACTIVE') throw new BadRequestException('Employee status is inactive');

    const now = data.offlineTimestamp ? new Date(data.offlineTimestamp) : new Date();
    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const todayDate = this.getNormalizedDate(now, tz);
    const existing = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: todayDate } },
    });

    if (existing && existing.clockIn) throw new BadRequestException('Already Checked In');

    const { status, lateMinutes } = this.evaluateClockIn(now, settings);

    if (status === 'LATE') {
      // Notify managers about late staff
      this.notificationsService.broadcastToRole({
        title: 'Staff Late',
        message: `${employee.firstName} ${employee.lastName} is late by ${lateMinutes} mins.`,
        type: 'WARNING',
        targetRole: 'MANAGER',
      }).catch(console.error);
    }

    const attendance = await this.prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: employee.id, date: todayDate } },
      update: { clockIn: now, status, lateMinutes },
      create: { employeeId: employee.id, date: todayDate, clockIn: now, status, lateMinutes },
    });

    await this.prisma.attendanceLog.create({
      data: {
        employeeId: employee.id,
        attendanceId: attendance.id,
        type: 'CLOCK_IN',
        method: 'DASHBOARD',
        device: data.device || 'User Device',
        location: data.location || 'Unknown',
      },
    });

    await this.logEmployeeTimeline(employee.id, 'Clocked In', `Clocked in at ${now.toLocaleTimeString()} via Dashboard. Status: ${status}`);
    this.eventsGateway.server.emit('attendance_update', { type: 'CLOCK_IN', name: employee.firstName });

    return { success: true, time: now, type: 'CLOCK_IN' };
  }

  async selfClockOut(userId: string, data: any) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
      include: { department: true, designation: true },
    });

    if (!employee) throw new BadRequestException('Employee record not found for this user');

    const now = data.offlineTimestamp ? new Date(data.offlineTimestamp) : new Date();
    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const todayDate = this.getNormalizedDate(now, tz);
    const attendance = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: todayDate } },
    });

    if (!attendance || !attendance.clockIn) throw new BadRequestException('Clock Out without Clock In');
    if (attendance.clockOut) throw new BadRequestException('Already Checked Out');
    if (attendance.breakStart && !attendance.breakEnd) throw new BadRequestException('Clock Out during active break');

    const {
      workingHours: finalWorkingHours,
      overtime,
      earlyExit,
      status: computedOutStatus,
    } = this.evaluateClockOut(
      attendance.clockIn,
      now,
      attendance.breakDuration,
      attendance.status,
      settings,
    );

    await this.prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        clockOut: now,
        workingHours: finalWorkingHours,
        overtime,
        earlyExit,
        status: computedOutStatus,
      },
    });

    await this.prisma.attendanceLog.create({
      data: {
        employeeId: employee.id,
        attendanceId: attendance.id,
        type: 'CLOCK_OUT',
        method: 'DASHBOARD',
        device: data.device || 'User Device',
        location: data.location || 'Unknown',
      },
    });

    await this.logEmployeeTimeline(employee.id, 'Clocked Out', `Clocked out at ${now.toLocaleTimeString()} via Dashboard. Working hours: ${finalWorkingHours.toFixed(2)}`);
    this.eventsGateway.server.emit('attendance_update', { type: 'CLOCK_OUT', name: employee.firstName });

    return { success: true, time: now, type: 'CLOCK_OUT' };
  }

  async selfStatus(userId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { userId },
    });

    if (!employee) throw new BadRequestException('Employee record not found for this user');

    const todayDate = this.getNormalizedDate();
    const attendance = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: todayDate } },
    });

    if (!attendance) {
      return { status: 'NOT_CLOCKED_IN', attendance: null };
    }

    if (attendance.clockOut) {
      return { status: 'CLOCKED_OUT', attendance };
    }

    if (attendance.breakStart && !attendance.breakEnd) {
      return { status: 'ON_BREAK', attendance };
    }

    return { status: 'CLOCKED_IN', attendance };
  }

  // --- Admin Queries & Roster Dashboard ---

  async getAttendanceRecords(query: {
    search?: string;
    departmentId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: {
      status?: string;
      date?: { gte?: Date; lte?: Date };
      employee?: {
        departmentId?: string;
        OR?: any[];
      };
    } = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.startDate || query.endDate) {
      where.date = {};
      if (query.startDate) {
        where.date.gte = new Date(`${query.startDate}T00:00:00.000Z`);
      }
      if (query.endDate) {
        where.date.lte = new Date(`${query.endDate}T23:59:59.000Z`);
      }
    }

    if (query.departmentId || query.search) {
      where.employee = {};
      if (query.departmentId) {
        where.employee.departmentId = query.departmentId;
      }
      if (query.search) {
        where.employee.OR = [
          { firstName: { contains: query.search } },
          { lastName: { contains: query.search } },
          { employeeId: { contains: query.search } },
        ];
      }
    }

    const [total, items] = await Promise.all([
      this.prisma.attendance.count({ where }),
      this.prisma.attendance.findMany({
        where,
        skip,
        take: limit,
        orderBy: { date: 'desc' },
        include: {
          employee: {
            include: { department: true, designation: true },
          },
          corrections: {
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
    ]);

    return { total, items, page, limit };
  }

  async getEmployeeAttendance(employeeId: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
    });
    if (!employee) throw new NotFoundException('Employee not found');

    const records = await this.prisma.attendance.findMany({
      where: { employeeId },
      orderBy: { date: 'desc' },
      include: {
        logs: true,
        corrections: true,
      },
    });

    return records;
  }

  // --- Reports APIs ---

  async getDailyReport(dateStr?: string) {
    const targetDate = dateStr
      ? new Date(`${dateStr}T00:00:00.000Z`)
      : this.getNormalizedDate();

    const records = await this.prisma.attendance.findMany({
      where: { date: targetDate },
      include: {
        employee: {
          include: { department: true, designation: true },
        },
      },
    });

    const activeEmployeesCount = await this.prisma.employee.count({
      where: { status: 'ACTIVE' },
    });

    const present = records.filter(
      (r) => r.status === 'PRESENT' || r.status === 'LATE',
    ).length;
    const late = records.filter((r) => r.status === 'LATE').length;
    const onBreak = records.filter((r) => r.status === 'ON_BREAK').length;
    const halfDay = records.filter((r) => r.status === 'HALF_DAY').length;
    const absent = Math.max(0, activeEmployeesCount - (present + halfDay));

    return {
      date: targetDate,
      totalEmployees: activeEmployeesCount,
      present,
      absent,
      late,
      onBreak,
      halfDay,
      attendancePercentage:
        activeEmployeesCount > 0
          ? ((present + halfDay) / activeEmployeesCount) * 100
          : 0,
      items: records,
    };
  }

  async getWeeklyReport(startDateStr?: string) {
    const end = new Date();
    const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startNormalized = startDateStr
      ? new Date(`${startDateStr}T00:00:00.000Z`)
      : start;

    const records = await this.prisma.attendance.findMany({
      where: {
        date: {
          gte: startNormalized,
          lte: end,
        },
      },
      include: {
        employee: {
          include: { department: true },
        },
      },
    });

    return records;
  }

  async getMonthlyReport(month?: number, year?: number) {
    const now = new Date();
    const tYear = year || now.getFullYear();
    const tMonth = month ? month - 1 : now.getMonth();

    const start = new Date(Date.UTC(tYear, tMonth, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(tYear, tMonth + 1, 0, 23, 59, 59, 999));

    const records = await this.prisma.attendance.findMany({
      where: {
        date: {
          gte: start,
          lte: end,
        },
      },
      include: {
        employee: {
          include: { department: true, designation: true },
        },
      },
    });

    return records;
  }

  // --- Corrections Management ---

  async getCorrections(status?: string) {
    const where: any = {};
    if (status) {
      where.status = status;
    }

    return this.prisma.attendanceCorrection.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        employee: {
          select: { id: true, firstName: true, lastName: true, employeeId: true },
        },
      },
    });
  }

  async createCorrection(requestedById: string, data: CreateCorrectionDto) {
    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const dateStr = data.correctedDate.slice(0, 10);
    const normalizedDate = new Date(`${dateStr}T00:00:00.000Z`);

    const attendance = await this.prisma.attendance.findFirst({
      where: {
        employeeId: data.employeeId,
        date: normalizedDate,
      },
    });

    return this.prisma.attendanceCorrection.create({
      data: {
        employeeId: data.employeeId,
        attendanceId: attendance?.id,
        requestedById,
        correctedDate: normalizedDate,
        type: data.type,
        correctedTime: this.parseDateTimeInput(dateStr, data.correctedTime, tz),
        reason: data.reason,
        status: 'PENDING',
      },
    });
  }

  async handleCorrectionApproval(
    id: string,
    approvedById: string,
    data: UpdateCorrectionDto,
  ) {
    const correction = await this.prisma.attendanceCorrection.findUnique({
      where: { id },
      include: { employee: true },
    });

    if (!correction)
      throw new NotFoundException('Correction request not found');
    if (correction.status !== 'PENDING')
      throw new BadRequestException('Request is already processed');

    if (data.status === 'REJECTED') {
      return this.prisma.attendanceCorrection.update({
        where: { id },
        data: {
          status: 'REJECTED',
          approvedById,
          reason: data.reason || correction.reason,
        },
      });
    }

    // Process approval
    const settings = await this.getSettings();
    const updateData: {
      clockIn?: Date;
      clockOut?: Date;
      status?: string;
      lateMinutes?: number;
      workingHours?: number;
      overtime?: number;
      earlyExit?: boolean;
    } = {};

    if (correction.type === 'CLOCK_IN') {
      updateData.clockIn = correction.correctedTime;
      const evalIn = this.evaluateClockIn(correction.correctedTime, settings);
      updateData.status = evalIn.status;
      updateData.lateMinutes = evalIn.lateMinutes;
    } else if (correction.type === 'CLOCK_OUT') {
      updateData.clockOut = correction.correctedTime;
      const attendance = await this.prisma.attendance.findFirst({
        where: {
          employeeId: correction.employeeId,
          date: correction.correctedDate,
        },
      });

      if (attendance && attendance.clockIn) {
        const evalOut = this.evaluateClockOut(
          attendance.clockIn,
          correction.correctedTime,
          attendance.breakDuration,
          attendance.status,
          settings,
        );
        updateData.workingHours = evalOut.workingHours;
        updateData.overtime = evalOut.overtime;
        updateData.earlyExit = evalOut.earlyExit;
        updateData.status = evalOut.status;
      }
    }

    // Upsert or update Attendance
    await this.prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: correction.employeeId,
          date: correction.correctedDate,
        },
      },
      update: updateData,
      create: {
        employeeId: correction.employeeId,
        date: correction.correctedDate,
        ...updateData,
      },
    });

    await this.logEmployeeTimeline(
      correction.employeeId,
      'Attendance Corrected',
      `Manual attendance correction (${correction.type}) approved by manager.`,
    );

    return this.prisma.attendanceCorrection.update({
      where: { id },
      data: {
        status: 'APPROVED',
        approvedById,
      },
    });
  }

  async adminUpsertRecord(adminUserId: string, data: AdminUpsertAttendanceDto) {
    const employee = await this.prisma.employee.findFirst({
      where: {
        OR: [{ id: data.employeeId }, { employeeId: data.employeeId }],
      },
    });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const settings = await this.getSettings();
    const tz = this.resolveTimeZone(settings.timezone);
    const dateStr = data.date.slice(0, 10);
    const normalizedDate = new Date(`${dateStr}T00:00:00.000Z`);
    if (Number.isNaN(normalizedDate.getTime())) {
      throw new BadRequestException('Invalid attendance date');
    }

    const existing = await this.prisma.attendance.findUnique({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: normalizedDate,
        },
      },
    });

    const clockIn =
      data.clockIn && data.clockIn.trim()
        ? this.parseDateTimeInput(dateStr, data.clockIn, tz)
        : existing?.clockIn ?? null;

    const clockOut =
      data.clockOut && data.clockOut.trim()
        ? this.parseDateTimeInput(dateStr, data.clockOut, tz)
        : existing?.clockOut ?? null;

    let status = data.status ? data.status.toUpperCase() : existing?.status || 'PRESENT';
    let lateMinutes = existing?.lateMinutes || 0;
    let workingHours = existing?.workingHours || 0;
    let overtime = existing?.overtime || 0;
    let earlyExit = existing?.earlyExit || false;

    if (clockIn && (!data.status || data.status === 'AUTO')) {
      const evalIn = this.evaluateClockIn(clockIn, settings);
      status = evalIn.status;
      lateMinutes = evalIn.lateMinutes;
    } else if (status === 'PRESENT') {
      lateMinutes = 0;
    } else if (status === 'LATE' && clockIn) {
      const evalIn = this.evaluateClockIn(clockIn, settings);
      lateMinutes = Math.max(1, evalIn.lateMinutes);
    }

    if (clockIn && clockOut) {
      const evalOut = this.evaluateClockOut(
        clockIn,
        clockOut,
        existing?.breakDuration || 0,
        status,
        settings,
      );
      workingHours = evalOut.workingHours;
      overtime = evalOut.overtime;
      earlyExit = evalOut.earlyExit;
      // Preserve explicit admin status override (e.g. PRESENT / ABSENT / LATE / HALF_DAY)
      if (!data.status || data.status === 'AUTO') {
        status = evalOut.status;
      }
    }

    const record = await this.prisma.attendance.upsert({
      where: {
        employeeId_date: {
          employeeId: employee.id,
          date: normalizedDate,
        },
      },
      update: {
        clockIn,
        clockOut,
        status,
        lateMinutes,
        workingHours,
        overtime,
        earlyExit,
      },
      create: {
        employeeId: employee.id,
        date: normalizedDate,
        clockIn,
        clockOut,
        status,
        lateMinutes,
        workingHours,
        overtime,
        earlyExit,
      },
      include: {
        employee: {
          include: { department: true, designation: true },
        },
      },
    });

    await this.prisma.attendanceLog.create({
      data: {
        employeeId: employee.id,
        attendanceId: record.id,
        type: clockOut ? 'CLOCK_OUT' : 'CLOCK_IN',
        method: 'MANUAL_ADMIN',
        device: `Admin Edit (${adminUserId.slice(0, 8)})`,
        location: data.notes || 'Admin Roster Adjustment',
      },
    });

    await this.logEmployeeTimeline(
      employee.id,
      'Attendance Updated',
      `Attendance for ${dateStr} set to ${status}${data.notes ? ` (${data.notes})` : ''}.`,
    );

    this.eventsGateway.server.emit('attendance_update', {
      type: 'MANUAL_EDIT',
      name: employee.firstName,
    });

    return record;
  }
}
