import { Module } from '@nestjs/common';
import { SpeedAutomationService } from './speed-automation.service';
import { AnalyticsModule } from '../analytics/analytics.module';
import { SettingsModule } from '../settings/settings.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { MembersModule } from '../members/members.module';
import { BillingModule } from '../billing/billing.module';
import { EmployeesModule } from '../employees/employees.module';

@Module({
  imports: [
    AnalyticsModule,
    SettingsModule,
    SubscriptionsModule,
    MembersModule,
    BillingModule,
    EmployeesModule,
  ],
  providers: [SpeedAutomationService],
  exports: [SpeedAutomationService],
})
export class SpeedAutomationModule {}
