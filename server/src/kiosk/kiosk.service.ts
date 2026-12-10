import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service'; // Assuming standard Prisma location
import { MemberCheckInDto, EmployeeCheckInDto } from './dto/kiosk.dto';
import { EventsGateway } from '../events/events.gateway';
import * as bcrypt from 'bcrypt';

@Injectable()
export class KioskService {
  constructor(
    private readonly prisma: PrismaService,
    private eventsGateway: EventsGateway,
  ) {}

  async memberCheckIn(dto: MemberCheckInDto) {
    const { identifier } = dto;

    // Find member by memberId or mobile
    const member = await this.prisma.member.findFirst({
      where: {
        OR: [
          { memberId: identifier },
          { mobile: identifier },
        ],
      },
    });

    if (!member) {
      throw new NotFoundException('Member not found with the provided identifier.');
    }

    // Create check-in record
    await this.prisma.memberCheckIn.create({
      data: {
        memberId: member.id,
      },
    });

    this.eventsGateway.server.emit('live_checkin', { type: 'MEMBER', name: member.firstName });

    return {
      success: true,
      memberName: `${member.firstName} ${member.lastName}`.trim(),
      message: 'Check-in successful',
    };
  }

  async employeeCheckIn(dto: EmployeeCheckInDto) {
    const { employeeId, pin } = dto;

    // Look up Employee by employeeId
    const employee = await this.prisma.employee.findUnique({
      where: { employeeId },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found with the provided ID.');
    }
    if (employee.status !== 'ACTIVE') {
      throw new UnauthorizedException('Employee account is inactive.');
    }

    // Compare pin using bcrypt
    const isPinValid = employee.hashedPin ? await bcrypt.compare(pin, employee.hashedPin) : false;
    if (!isPinValid) {
      throw new UnauthorizedException('Invalid PIN.');
    }

    // Normalize date to IST midnight (YYYY-MM-DDT00:00:00.000Z) matching AttendanceService
    const istStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const today = new Date(`${istStr}T00:00:00.000Z`);

    const existing = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId: employee.id, date: today } },
    });

    if (!existing) {
      await this.prisma.attendance.create({
        data: {
          employeeId: employee.id,
          date: today,
          clockIn: new Date(),
          status: 'PRESENT',
        },
      });
    } else if (!existing.clockOut) {
      await this.prisma.attendance.update({
        where: { id: existing.id },
        data: { clockOut: new Date() },
      });
      this.eventsGateway.server.emit('live_checkin', { type: 'STAFF', name: employee.firstName });
      return {
        success: true,
        employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
        message: 'Employee check-out successful',
      };
    }

    this.eventsGateway.server.emit('live_checkin', { type: 'STAFF', name: employee.firstName });

    return {
      success: true,
      employeeName: `${employee.firstName} ${employee.lastName}`.trim(),
      message: 'Employee check-in successful',
    };
  }
}
