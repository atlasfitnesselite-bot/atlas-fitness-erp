import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AttendanceAnalyticsService } from '../attendance/attendance-analytics.service';
import { SetPayrollStructureDto, GenerateSalarySlipDto } from './dto/payroll.dto';

@Injectable()
export class PayrollService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly attendanceAnalytics: AttendanceAnalyticsService
  ) {}

  async getStructure(employeeId: string) {
    const structure = await this.prisma.payrollStructure.findUnique({
      where: { employeeId },
    });
    if (!structure) {
      return {
        employeeId,
        baseSalary: 0,
        standardAllowances: "{}",
        standardDeductions: "{}",
      };
    }
    return structure;
  }

  async setStructure(employeeId: string, dto: SetPayrollStructureDto) {
    const employee = await this.prisma.employee.findUnique({
      where: { id: employeeId },
    });
    
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    return this.prisma.payrollStructure.upsert({
      where: { employeeId },
      update: {
        baseSalary: dto.baseSalary,
        standardAllowances: JSON.stringify(dto.standardAllowances ?? {}),
        standardDeductions: JSON.stringify(dto.standardDeductions ?? {}),
      },
      create: {
        employeeId,
        baseSalary: dto.baseSalary,
        standardAllowances: JSON.stringify(dto.standardAllowances ?? {}),
        standardDeductions: JSON.stringify(dto.standardDeductions ?? {}),
      },
    });
  }

  async generateSlips(dto: GenerateSalarySlipDto) {
    const { month, year } = dto;

    const activeEmployees = await this.prisma.employee.findMany({
      where: { status: 'ACTIVE' },
      include: {
        payrollStructure: true,
        commissions: {
          where: { status: 'PENDING', month, year } // Need to ensure month/year exists on TrainerCommission
        }
      }
    });
    
    const createdSlips = [];
    
    for (const emp of activeEmployees) {
      if (!emp.payrollStructure) continue;
      
      // Compute actual attendance summary dynamically before processing
      await this.attendanceAnalytics.syncPayrollSummary(emp.id, month, year);

      // Fetch the updated summary
      const summaries = await this.prisma.attendanceSummary.findMany({
        where: { employeeId: emp.id, month, year }
      });
      const summary = summaries[0];

      const struct = emp.payrollStructure;
      const baseSalary = struct.baseSalary;

      const workingDays = summary?.workingDays || 0;
      const presentDays = summary?.presentDays || 0;
      const lateMinutes = summary?.lateMinutes || 0;
      const overtimeHours = summary?.overtimeHours || 0;
      const unpaidLeaveDays = summary?.unpaidLeave || 0;
      const absentDays = summary?.absentDays || 0;

      const daysInMonth = new Date(year, month, 0).getDate();
      const perDaySalary = baseSalary / daysInMonth;
      const lopDays = unpaidLeaveDays + absentDays;
      const lopDeduction = Number((lopDays * perDaySalary).toFixed(2));
      const lateDeduction = Number((lateMinutes * (baseSalary / daysInMonth / 480)).toFixed(2));
      const overtimePay = Number((overtimeHours * (baseSalary / daysInMonth / 8) * 1.5).toFixed(2));

      const safeParseObj = (raw: any) => {
        if (!raw) return null;
        if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
        if (typeof raw === 'string') {
          try {
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
          } catch {
            return null;
          }
        }
        return null;
      };

      let allowancesTotal = 0;
      const parsedAllowances = safeParseObj(struct.standardAllowances);
      if (parsedAllowances) {
        allowancesTotal = Object.values(parsedAllowances as Record<string, any>).reduce((sum: number, val: any) => sum + (Number(val) || 0), 0);
      }

      let deductionsTotal = 0;
      const parsedDeductions = safeParseObj(struct.standardDeductions);
      if (parsedDeductions) {
        deductionsTotal = Object.values(parsedDeductions as Record<string, any>).reduce((sum: number, val: any) => sum + (Number(val) || 0), 0);
      }

      const ptCommission = emp.commissions?.reduce((sum, comm) => sum + (comm.amount || 0), 0) || 0;

      const grossPay = Number((baseSalary + allowancesTotal + overtimePay + ptCommission).toFixed(2));
      const netPay = Number(Math.max(0, grossPay - deductionsTotal - lateDeduction - lopDeduction).toFixed(2));

      const slipData = {
        employeeId: emp.id,
        month,
        year,
        baseSalary,
        workingDays: presentDays || workingDays,
        leaveDays: Math.round((summary?.paidLeave || 0) + unpaidLeaveDays),
        lateMinutes,
        overtimeHours,
        standardAllowances: allowancesTotal,
        overtimePay,
        ptCommission,
        standardDeductions: deductionsTotal,
        latePenalties: lateDeduction,
        otherPenalties: lopDeduction,
        grossPay,
        netPay,
        status: 'DRAFT',
      };

      const existingSlip = await this.prisma.salarySlip.findFirst({
        where: { employeeId: emp.id, month, year }
      });
      
      let slip;
      if (existingSlip) {
        if (existingSlip.status === 'PAID') {
          createdSlips.push(existingSlip);
          continue;
        }
        slip = await this.prisma.salarySlip.update({
          where: { id: existingSlip.id },
          data: slipData
        });
      } else {
        slip = await this.prisma.salarySlip.create({
          data: slipData
        });
      }
      
      createdSlips.push(slip);
    }

    return createdSlips;
  }

  async getAllSlips(month?: number, year?: number) {
    const whereClause: any = {};
    if (month) whereClause.month = month;
    if (year) whereClause.year = year;
    
    return this.prisma.salarySlip.findMany({
      where: whereClause,
      include: {
        employee: {
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            email: true,
            mobile: true,
            designation: true,
            department: true,
          },
        },
      },
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
      ],
    });
  }

  async getSlips(employeeId: string, year?: number) {
    const whereClause: any = { employeeId };
    if (year) {
      whereClause.year = year;
    }
    
    return this.prisma.salarySlip.findMany({
      where: whereClause,
      orderBy: [
        { year: 'desc' },
        { month: 'desc' },
      ],
    });
  }

  async getMySlips(userId: string, year?: number) {
    const emp = await this.prisma.employee.findUnique({ where: { userId } });
    if (!emp) return [];
    return this.getSlips(emp.id, year);
  }

  async markAsPaid(id: string) {
    const slip = await this.prisma.salarySlip.findUnique({ 
      where: { id },
      include: { employee: true }
    });
    if (!slip) throw new NotFoundException('Slip not found');

    const updatedSlip = await this.prisma.salarySlip.update({
      where: { id },
      data: { status: 'PAID' }
    });

    // Also mark associated commissions as PAID
    await this.prisma.trainerCommission.updateMany({
      where: { 
        trainerId: slip.employeeId,
        month: slip.month,
        year: slip.year,
        status: 'PENDING'
      },
      data: { status: 'PAID' }
    });

    if (slip.employee.userId) {
      await this.notificationsService.createNotification({
        userId: slip.employee.userId,
        title: 'Salary Processed',
        message: `Your salary for ${slip.month}/${slip.year} has been processed and marked as PAID.`,
        type: 'Payroll'
      });
    }

    return updatedSlip;
  }

  async updateSlip(id: string, bonuses: number, otherPenalties: number) {
    const slip = await this.prisma.salarySlip.findUnique({ where: { id } });
    if (!slip) throw new NotFoundException('Slip not found');

    const grossPay = slip.baseSalary + slip.standardAllowances + slip.overtimePay + slip.ptCommission + (bonuses || 0);
    const netPay = grossPay - slip.standardDeductions - slip.latePenalties - (otherPenalties || 0);

    return this.prisma.salarySlip.update({
      where: { id },
      data: {
        bonuses: bonuses || 0,
        otherPenalties: otherPenalties || 0,
        grossPay,
        netPay
      }
    });
  }

  async getSummary(month?: number, year?: number) {
    const whereClause: any = {};
    if (month) whereClause.month = month;
    if (year) whereClause.year = year;
    
    const slips = await this.prisma.salarySlip.findMany({ where: whereClause });
    
    let totalGross = 0;
    let totalNet = 0;
    let paidCount = 0;
    let draftCount = 0;
    
    for (const slip of slips) {
      totalGross += slip.grossPay;
      totalNet += slip.netPay;
      if (slip.status === 'PAID') paidCount++;
      else if (slip.status === 'DRAFT') draftCount++;
    }
    
    const employees = new Set(slips.map(s => s.employeeId));
    
    return {
      totalGross,
      totalNet,
      totalEmployees: employees.size,
      paidCount,
      draftCount,
    };
  }
}
