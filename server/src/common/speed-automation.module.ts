import { Module } from '@nestjs/common';
import { SpeedAutomationService } from './speed-automation.service';
import { AnalyticsModule } from '../analytics/analytics.module';
import { SettingsModule } from '../settings/settings.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { MembersModule } from '../members/members.module';

@Module({
  imports: [
    AnalyticsModule,
    SettingsModule,
    SubscriptionsModule,
    MembersModule,
  ],
  providers: [SpeedAutomationService],
  exports: [SpeedAutomationService],
})
export class SpeedAutomationModule {}
