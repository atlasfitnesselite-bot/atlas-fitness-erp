import { Module } from '@nestjs/common';
import { PortalController, PromoCodesController } from './portal.controller';
import { PortalService } from './portal.service';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [BillingModule],
  controllers: [PortalController, PromoCodesController],
  providers: [PortalService],
})
export class PortalModule {}
