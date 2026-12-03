import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Req, UnauthorizedException, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../rbac/guards/roles.guard';
import { Roles } from '../rbac/decorators/roles.decorator';
import { PtService } from './pt.service';
import { BookSessionDto, CreateFitnessPlanDto, CreateMeasurementDto, CreateCommissionDto, CompleteSessionDto } from './dto/pt.dto';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('pt')
export class PtController {
  constructor(private readonly ptService: PtService) {}

  @Roles('OWNER', 'MANAGER', 'TRAINER', 'RECEPTION')
  @Get('sessions')
  async getSessions() {
    return this.ptService.getSessions();
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER', 'RECEPTION')
  @Post('sessions')
  async createSession(@Body() dto: BookSessionDto) {
    return this.ptService.bookSession(dto);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER', 'RECEPTION')
  @Post('sessions/book')
  async bookSession(@Body() dto: BookSessionDto) {
    return this.ptService.bookSession(dto);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Get('fitness-plans')
  async getFitnessPlans(@Query('memberId') memberId?: string) {
    return this.ptService.getFitnessPlans(memberId);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Post('fitness-plans')
  async createFitnessPlan(@Body() dto: CreateFitnessPlanDto) {
    return this.ptService.createFitnessPlan(dto);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Put('fitness-plans/:id')
  async updateFitnessPlan(@Param('id') id: string, @Body() dto: any) {
    return this.ptService.updateFitnessPlan(id, dto);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Delete('fitness-plans/:id')
  async deleteFitnessPlan(@Param('id') id: string) {
    return this.ptService.deleteFitnessPlan(id);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Post('fitness-plans/:id/email')
  async emailFitnessPlan(@Param('id') id: string) {
    return this.ptService.emailFitnessPlan(id);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Put('sessions/:id/status')
  async updateSessionStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('notes') notes?: string,
  ) {
    return this.ptService.updateSessionStatus(id, status, notes);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Put('sessions/:sessionId/complete')
  async completeSession(
    @Param('sessionId') sessionId: string,
    @Body() dto: CompleteSessionDto
  ) {
    return this.ptService.completeSession(sessionId, dto);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Put('sessions/:id/notes') // Note: Using Put for compatibility, but acts as Patch
  async updateSessionNotes(
    @Param('id') id: string,
    @Body('notes') notes: string,
  ) {
    return this.ptService.updateSessionNotes(id, notes);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Put('sessions/:id/feedback')
  async updateSessionFeedback(
    @Param('id') id: string,
    @Body('clientFeedback') clientFeedback: string,
  ) {
    return this.ptService.updateSessionFeedback(id, clientFeedback);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('TRAINER', 'OWNER', 'MANAGER')
  @Get('trainer/stats')
  async getTrainerStats(
    @Req() req: { user?: { id?: string; roles?: string[] } },
    @Query('trainerId') trainerId?: string,
  ) {
    if (!req.user || !req.user.id) throw new UnauthorizedException();
    return this.ptService.getTrainerStats(req.user.id, req.user.roles || [], trainerId);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('TRAINER', 'MANAGER', 'OWNER')
  @Get('trainer/dashboard')
  async getTrainerDashboard(
    @Req() req: { user?: { id?: string } },
    @Query('trainerId') trainerId?: string,
    @Query('month') month?: string,
  ) {
    if (!req.user || !req.user.id) throw new UnauthorizedException();
    return this.ptService.getTrainerDashboard(req.user.id, { trainerId, month });
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('TRAINER', 'MANAGER', 'OWNER')
  @Post('trainer/today-done')
  async toggleTodayDone(
    @Req() req: { user?: { id?: string } },
    @Body() body: { memberId: string; done: boolean; startTime?: string; notes?: string; trainerId?: string },
  ) {
    if (!req.user || !req.user.id) throw new UnauthorizedException();
    return this.ptService.toggleTodayDone(req.user.id, body);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Get('reports/monthly')
  async getMonthlyPtReport(
    @Req() req: { user?: { id?: string; roles?: string[] } },
    @Query('month') month?: string,
    @Query('trainerId') trainerId?: string,
  ) {
    if (!req.user || !req.user.id) throw new UnauthorizedException();
    return this.ptService.getMonthlyPtReport(req.user.id, req.user.roles || [], { month, trainerId });
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Get('members/:memberId/profile')
  async getMemberProfile(@Param('memberId') memberId: string) {
    return this.ptService.getMemberProfile(memberId);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Get('members/:memberId/progress')
  async getMemberProgress(@Param('memberId') memberId: string) {
    return this.ptService.getMemberProgress(memberId);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Post('members/:memberId/measurements')
  async addMeasurement(
    @Param('memberId') memberId: string,
    @Body() dto: CreateMeasurementDto
  ) {
    return this.ptService.addMeasurement(memberId, dto);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Post('members/:memberId/progress-photos/url')
  async addProgressPhotoUrl(
    @Param('memberId') memberId: string,
    @Body('photoUrl') photoUrl: string,
  ) {
    if (!photoUrl) throw new Error('photoUrl is required');
    return this.ptService.addProgressPhoto(memberId, photoUrl);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Post('members/:memberId/progress-photos')
  @UseInterceptors(FileInterceptor('photo', {
    storage: diskStorage({
      destination: './uploads/pt',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
  }))
  async uploadProgressPhoto(
    @Param('memberId') memberId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new Error('Photo file is required');
    const photoUrl = `/uploads/pt/${file.filename}`;
    return this.ptService.addProgressPhoto(memberId, photoUrl);
  }

  @Roles('TRAINER', 'OWNER', 'MANAGER')
  @Get('trainer/commission')
  async getMyCommission(
    @Req() req: { user?: { id?: string; roles?: string[] } },
    @Query('trainerId') trainerId?: string,
  ) {
    if (!req.user || !req.user.id) throw new UnauthorizedException();
    return this.ptService.getMyCommission(req.user.id, req.user.roles || [], trainerId);
  }

  @Roles('OWNER', 'MANAGER')
  @Get('commission/:trainerId')
  async getCommission(@Param('trainerId') trainerId: string) {
    return this.ptService.getCommission(trainerId);
  }

  @Roles('OWNER', 'MANAGER')
  @Put('commission/:id/pay')
  async markCommissionPaid(@Param('id') id: string) {
    return this.ptService.markCommissionPaid(id);
  }

  @Roles('OWNER', 'MANAGER')
  @Post('commission')
  async createCommission(@Body() dto: CreateCommissionDto) {
    return this.ptService.createCommission(dto);
  }

  @Roles('OWNER', 'MANAGER', 'TRAINER')
  @Get('leaderboard')
  async getLeaderboard() {
    return this.ptService.getLeaderboard();
  }

  // --- Dedicated Personal Trainers Hub ---
  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  @Get('trainers')
  getTrainers(@Query('compact') compact?: string) {
    return this.ptService.getTrainers(compact === 'true');
  }

  @Roles('OWNER', 'MANAGER')
  @Post('trainers')
  createTrainer(@Body() body: any) {
    return this.ptService.createTrainer(body);
  }

  @Roles('OWNER', 'MANAGER')
  @Put('trainers/:id')
  updateTrainer(@Param('id') id: string, @Body() body: any) {
    return this.ptService.updateTrainer(id, body);
  }

  @Roles('OWNER', 'MANAGER')
  @Delete('trainers/:id')
  deleteTrainer(@Param('id') id: string) {
    return this.ptService.deleteTrainer(id);
  }

  @Roles('OWNER', 'MANAGER', 'RECEPTION', 'TRAINER')
  @Get('packages')
  getPtPackages() {
    return this.ptService.getPtPackages();
  }

  @Roles('OWNER', 'MANAGER')
  @Post('packages')
  createPtPackage(@Body() body: any) {
    return this.ptService.createPtPackage(body);
  }

  @Roles('OWNER', 'MANAGER')
  @Delete('packages/:id')
  deletePtPackage(@Param('id') id: string) {
    return this.ptService.deletePtPackage(id);
  }

  @Roles('OWNER', 'MANAGER', 'RECEPTION', 'TRAINER')
  @Get('assignments')
  getAssignments() {
    return this.ptService.getAssignments();
  }

  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  @Post('assignments')
  assignTrainerToMember(@Body() body: any) {
    return this.ptService.assignTrainerToMember(body);
  }

  @Roles('OWNER', 'MANAGER', 'RECEPTION', 'TRAINER')
  @Put('assignments/:id/slot')
  updateAssignmentSlot(
    @Req() req: { user?: { roles?: string[] } },
    @Param('id') id: string,
    @Body('preferredSlotStart') preferredSlotStart: string | null,
  ) {
    return this.ptService.updateAssignmentSlot(id, preferredSlotStart, req.user?.roles || []);
  }

  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  @Put('assignments/:id/lock')
  toggleSlotLock(
    @Param('id') id: string,
    @Body('slotLocked') slotLocked: boolean,
  ) {
    return this.ptService.toggleSlotLock(id, slotLocked);
  }

  @Roles('OWNER', 'MANAGER', 'RECEPTION')
  @Get('admin/daily-activities')
  getAdminDailyActivities(
    @Query('date') date?: string,
    @Query('trainerId') trainerId?: string,
  ) {
    return this.ptService.getAdminDailyActivities({ date, trainerId });
  }
}
