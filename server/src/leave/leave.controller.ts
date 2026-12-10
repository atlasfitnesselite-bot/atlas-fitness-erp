import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../rbac/guards/roles.guard';
import { Roles } from '../rbac/decorators/roles.decorator';
import { LeaveService } from './leave.service';
import {
  CreateLeaveTypeDto,
  UpdateLeaveTypeDto,
  CreateLeaveRequestDto,
  ApproveLeaveRequestDto,
  CreateHolidayDto,
  UpdateHolidayDto,
  AdjustLeaveBalanceDto,
} from './dto/leave.dto';

@Controller('leave')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  // --- LEAVE TYPES ---
  @Get('types')
  getLeaveTypes() {
    return this.leaveService.getLeaveTypes();
  }

  @Get('types/:id')
  getLeaveTypeById(@Param('id') id: string) {
    return this.leaveService.getLeaveTypeById(id);
  }

  @Post('types')
  @Roles('OWNER', 'MANAGER')
  createLeaveType(@Body() dto: CreateLeaveTypeDto) {
    return this.leaveService.createLeaveType(dto);
  }

  @Put('types/:id')
  @Roles('OWNER', 'MANAGER')
  updateLeaveType(@Param('id') id: string, @Body() dto: UpdateLeaveTypeDto) {
    return this.leaveService.updateLeaveType(id, dto);
  }

  @Delete('types/:id')
  @Roles('OWNER', 'MANAGER')
  deleteLeaveType(@Param('id') id: string) {
    return this.leaveService.deleteLeaveType(id);
  }

  // --- LEAVE BALANCES ---
  @Get('balances')
  getLeaveBalances(
    @Query('employeeId') employeeId?: string,
    @Query('year') year?: string,
  ) {
    return this.leaveService.getLeaveBalances(
      employeeId,
      year ? parseInt(year, 10) : undefined,
    );
  }

  @Post('balances/adjust')
  @Roles('OWNER', 'MANAGER')
  adjustLeaveBalance(@Body() dto: AdjustLeaveBalanceDto) {
    return this.leaveService.adjustLeaveBalance(dto);
  }

  // --- LEAVE REQUESTS ---
  @Get('requests')
  async getLeaveRequests(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('employeeId') employeeId?: string,
  ) {
    const roles: string[] = req.user?.roles || [];
    const isAdmin = roles.includes('OWNER') || roles.includes('MANAGER');
    let targetEmpId = employeeId;
    if (!isAdmin) {
      const emp = await this.leaveService['prisma'].employee.findUnique({
        where: { userId: req.user?.id },
        select: { id: true },
      });
      if (!emp) return [];
      targetEmpId = emp.id;
    }
    return this.leaveService.getLeaveRequests(status, targetEmpId);
  }

  @Post('requests')
  async createLeaveRequest(@Req() req: any, @Body() dto: CreateLeaveRequestDto) {
    if (!dto.employeeId) {
      const emp = await this.leaveService['prisma'].employee.findUnique({
        where: { userId: req.user?.id },
        select: { id: true },
      });
      if (emp) dto.employeeId = emp.id;
    }
    return this.leaveService.createLeaveRequest(dto as any);
  }

  @Put('requests/:id/approve')
  @Roles('OWNER', 'MANAGER')
  async approveLeaveRequest(
    @Param('id') id: string,
    @Body() dto: ApproveLeaveRequestDto,
    @Req() req: any,
  ) {
    // Find the employee ID for the logged-in user
    const employee = await this.leaveService['prisma'].employee.findUnique({
      where: { userId: req.user.id }
    });
    
    // If the user has an associated employee record, set managerId; otherwise clear User.id so FK to Employee doesn't fail
    dto.managerId = employee ? employee.id : undefined;
    
    return this.leaveService.approveLeaveRequest(id, dto);
  }

  @Put('requests/:id/cancel')
  cancelLeaveRequest(@Param('id') id: string) {
    return this.leaveService.cancelLeaveRequest(id);
  }

  // --- HOLIDAYS ---
  @Get('holidays')
  getHolidays(@Query('year') year?: string) {
    return this.leaveService.getHolidays(year ? parseInt(year, 10) : undefined);
  }

  @Post('holidays')
  @Roles('OWNER', 'MANAGER')
  createHoliday(@Body() dto: CreateHolidayDto) {
    return this.leaveService.createHoliday(dto);
  }

  @Put('holidays/:id')
  @Roles('OWNER', 'MANAGER')
  updateHoliday(@Param('id') id: string, @Body() dto: UpdateHolidayDto) {
    return this.leaveService.updateHoliday(id, dto);
  }

  @Delete('holidays/:id')
  @Roles('OWNER', 'MANAGER')
  deleteHoliday(@Param('id') id: string) {
    return this.leaveService.deleteHoliday(id);
  }

  // --- DASHBOARD ---
  @Get('dashboard/stats')
  getDashboardStats() {
    return this.leaveService.getLeaveDashboardStats();
  }
}
