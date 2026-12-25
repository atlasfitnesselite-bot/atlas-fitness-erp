import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService } from './email.service';
import { syncExpiredSubscriptionsInDb } from '../common/membership-renewal.helper';

@Injectable()
export class BillingCronService {
  private readonly logger = new Logger(BillingCronService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * Runs daily at 10:00 AM to mark expired memberships and send 5-day expiry reminders.
   */
  @Cron('0 10 * * *')
  async handleDailyMembershipExpiryCheck() {
    this.logger.log('Running daily membership expiry check...');
    try {
      const now = new Date();
      const startOfToday = new Date(now);
      startOfToday.setHours(0, 0, 0, 0);

      const endOfFiveDays = new Date(startOfToday);
      endOfFiveDays.setDate(endOfFiveDays.getDate() + 5);
      endOfFiveDays.setHours(23, 59, 59, 999);

      // 1 & 2. Sync expired subscriptions, mark members without ACTIVE/FROZEN plans EXPIRED,
      // and reactivate any EXPIRED/INACTIVE member that has a valid unexpired ACTIVE subscription.
      const syncRes = await syncExpiredSubscriptionsInDb(this.prisma, now);
      if (
        syncRes.expiredSubscriptionsCount > 0 ||
        syncRes.expiredMembersCount > 0 ||
        syncRes.reactivatedMembersCount > 0
      ) {
        this.logger.log(
          `Daily expiry sync: ${syncRes.expiredSubscriptionsCount} subs EXPIRED, ${syncRes.expiredMembersCount} members EXPIRED, ${syncRes.reactivatedMembersCount} members REACTIVATED.`,
        );
      }

      // 3. Send reminders for subscriptions expiring within the next 5 days
      const expiringSubs = await this.prisma.memberSubscription.findMany({
        where: {
          endDate: { gte: startOfToday, lte: endOfFiveDays },
          status: 'ACTIVE',
        },
        select: {
          endDate: true,
          member: {
            select: {
              id: true,
              memberId: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          plan: { select: { name: true } },
        },
      });

      for (const sub of expiringSubs) {
        if (!sub.member?.email) continue;
        const daysLeft = Math.max(
          0,
          Math.ceil((new Date(sub.endDate).getTime() - now.getTime()) / (1000 * 3600 * 24)),
        );
        await this.emailService.sendExpiryReminder(
          sub.member,
          sub.plan?.name || 'Gym',
          daysLeft,
          new Date(sub.endDate),
        );
      }
    } catch (err) {
      this.logger.error('Daily membership expiry cron failed', err);
    }
  }
}
