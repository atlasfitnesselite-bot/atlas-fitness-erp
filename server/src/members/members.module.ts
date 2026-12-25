import { Module } from '@nestjs/common';
import { MembersService } from './members.service';
import { MembersController, MembersPublicController } from './members.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [PrismaModule, BillingModule],
  controllers: [MembersPublicController, MembersController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
