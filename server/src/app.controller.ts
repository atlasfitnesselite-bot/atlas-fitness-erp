import { Controller, Get, Post, Optional, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AppService } from './app.service';
import { SpeedAutomationService } from './common/speed-automation.service';
import { RolesGuard } from './rbac/guards/roles.guard';
import { Roles } from './rbac/decorators/roles.decorator';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Optional() private readonly speedAutomation?: SpeedAutomationService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async getHealth() {
    if (this.speedAutomation) {
      return this.speedAutomation.getHealthStatus();
    }
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Get('health/warmup')
  async warmupCaches() {
    if (!this.speedAutomation) {
      return { warmed: [], timestamp: new Date().toISOString() };
    }
    return this.speedAutomation.warmHotCaches(false);
  }

  @Post('health/clear-cache')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('OWNER', 'MANAGER')
  async clearAndWarmCaches() {
    if (!this.speedAutomation) {
      return { cleared: true, timestamp: new Date().toISOString() };
    }
    return this.speedAutomation.clearAndRewarm();
  }
}
