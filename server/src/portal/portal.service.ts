import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import * as crypto from 'crypto';
import Razorpay from 'razorpay';
import { PrismaService } from '../prisma/prisma.service';
import { BillingService } from '../billing/billing.service';
import { ApiCacheService } from '../common/api-cache.service';
import {
  activateOrRenewMembershipInTx,
  addCalendarMonths,
  calculateInvoiceTotals,
  generateInvoiceNumber,
} from '../common/membership-renewal.helper';
import {
  CreatePromoCodeDto,
  PortalRegisterOrderDto,
  PortalRenewOrderDto,
  PortalVerifyPaymentDto,
  UpdatePromoCodeDto,
} from './portal.dto';

@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly billingService: BillingService,
    @Optional() private readonly apiCache?: ApiCacheService,
  ) {}

  private async getRazorpayConfig() {
    const settings = await this.prisma.companySettings.findFirst({
      where: {
        razorpayKeyId: { not: null },
        razorpayKeySecret: { not: null },
      },
    });
    const keyId = settings?.razorpayKeyId || process.env.RAZORPAY_KEY_ID;
    const keySecret = settings?.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      throw new BadRequestException(
        'Online payment (Razorpay) is not configured yet. Please ask gym reception to add Razorpay keys in Settings.',
      );
    }
    return {
      keyId,
      keySecret,
      instance: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    };
  }

  async getPublicBootstrap() {
    const [plans, razorpayStatus, settings] = await Promise.all([
      this.prisma.membershipPlan.findMany({
        where: { isActive: true },
        orderBy: [{ durationInMonths: 'asc' }, { price: 'asc' }],
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          durationInMonths: true,
        },
      }),
      this.billingService.getRazorpayStatus(),
      this.prisma.companySettings.findFirst({
        select: { companyName: true, companyContact: true, address: true },
      }),
    ]);

    return {
      plans,
      razorpay: razorpayStatus,
      gym: {
        name: settings?.companyName || 'Atlas Fitness Elite',
        contact: settings?.companyContact || '+91 99882 29441',
        address: settings?.address || 'Mallapur, Hyderabad',
      },
    };
  }

  async lookupMember(rawQuery: string) {
    const query = String(rawQuery || '').trim();
    if (!query) {
      throw new BadRequestException('Please enter your Email ID or Mobile Number');
    }

    const digitsOnly = query.replace(/\D/g, '');
    const last10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';

    const orClauses: any[] = [
      { email: { equals: query, mode: 'insensitive' } },
      { mobile: query },
    ];
    if (last10) {
      orClauses.push(
        { mobile: { endsWith: last10 } },
        { altMobile: { endsWith: last10 } },
      );
    }

    const [member, bootstrap] = await Promise.all([
      this.prisma.member.findFirst({
        where: { OR: orClauses },
        select: {
          id: true,
          memberId: true,
          firstName: true,
          lastName: true,
          email: true,
          mobile: true,
          status: true,
          subscriptions: {
            where: { status: { not: 'CANCELLED' } },
            orderBy: { endDate: 'desc' },
            take: 1,
            select: {
              id: true,
              status: true,
              startDate: true,
              endDate: true,
              plan: {
                select: {
                  id: true,
                  name: true,
                  durationInMonths: true,
                  price: true,
                },
              },
            },
          },
        },
      }),
      this.getPublicBootstrap(),
    ]);

    if (!member) {
      return {
        found: false,
        member: null,
        activeSubscription: null,
        ...bootstrap,
      };
    }

    const latestSub = member.subscriptions?.[0] || null;
    const maskedMobile =
      member.mobile && !member.mobile.startsWith('LEGACY-')
        ? member.mobile.replace(/.(?=.{4})/g, '•')
        : null;

    return {
      found: true,
      member: {
        id: member.id,
        memberId: member.memberId,
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
        mobile: maskedMobile,
        status: member.status,
      },
      activeSubscription: latestSub,
      ...bootstrap,
    };
  }

  // --- Admin Promo Code Management ---
  async listPromoCodes() {
    return this.prisma.promoCode.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPromoCode(dto: CreatePromoCodeDto) {
    const cleanCode = String(dto.code || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    if (!cleanCode || cleanCode.length < 2) {
      throw new BadRequestException('Promo code must be at least 2 characters');
    }
    const existing = await this.prisma.promoCode.findUnique({
      where: { code: cleanCode },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(`Promo code "${cleanCode}" already exists`);
    }
    let parsedExpiry: Date | null = null;
    if (dto.expiresAt) {
      parsedExpiry = new Date(dto.expiresAt);
      if (Number.isNaN(parsedExpiry.getTime())) {
        throw new BadRequestException('Invalid expiry date/time');
      }
    }
    return this.prisma.promoCode.create({
      data: {
        code: cleanCode,
        discountPercent: Number(dto.discountPercent),
        description: dto.description?.trim() || null,
        maxUses: dto.maxUses ? Number(dto.maxUses) : null,
        expiresAt: parsedExpiry,
        isActive: true,
      },
    });
  }

  async updatePromoCode(id: string, dto: UpdatePromoCodeDto) {
    const existing = await this.prisma.promoCode.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Promo code not found');
    return this.prisma.promoCode.update({
      where: { id },
      data: {
        ...(dto.discountPercent !== undefined
          ? { discountPercent: Number(dto.discountPercent) }
          : {}),
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.maxUses !== undefined ? { maxUses: dto.maxUses } : {}),
        ...(dto.expiresAt !== undefined
          ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null }
          : {}),
      },
    });
  }

  async deletePromoCode(id: string) {
    const existing = await this.prisma.promoCode.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Promo code not found');
    await this.prisma.promoCode.delete({ where: { id } });
    return { success: true };
  }

  async resolveValidPromo(rawCode?: string | null) {
    const clean = String(rawCode || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    if (!clean) return null;

    const promo = await this.prisma.promoCode.findUnique({
      where: { code: clean },
    });
    if (!promo || !promo.isActive) {
      throw new BadRequestException('Invalid or inactive promo code');
    }
    if (promo.expiresAt && new Date(promo.expiresAt) <= new Date()) {
      throw new BadRequestException('This promo code has expired');
    }
    if (promo.maxUses && promo.usageCount >= promo.maxUses) {
      throw new BadRequestException('This promo code usage limit has been reached');
    }
    return promo;
  }

  async validatePromoForPlan(code: string, planId?: string) {
    const promo = await this.resolveValidPromo(code);
    if (!promo) throw new BadRequestException('Promo code is required');

    let pricing: any = null;
    if (planId) {
      const plan = await this.prisma.membershipPlan.findUnique({
        where: { id: planId },
      });
      if (plan) {
        const totals = calculateInvoiceTotals({
          amount: plan.price,
          gstRate: 5,
          discount: promo.discountPercent,
          discountType: 'PERCENTAGE',
          lateFee: 0,
        });
        pricing = {
          baseAmount: plan.price,
          discountAmount: totals.discountVal,
          taxableAmount: totals.taxableAmount,
          gstAmount: totals.gstAmount,
          totalAmount: totals.totalAmount,
        };
      }
    }

    return {
      valid: true,
      code: promo.code,
      discountPercent: promo.discountPercent,
      description: promo.description,
      pricing,
    };
  }

  async createRenewOrder(dto: PortalRenewOrderDto) {
    const [member, plan, rzp, promo] = await Promise.all([
      this.prisma.member.findUnique({ where: { id: dto.memberId } }),
      this.prisma.membershipPlan.findUnique({ where: { id: dto.planId } }),
      this.getRazorpayConfig(),
      dto.promoCode ? this.resolveValidPromo(dto.promoCode) : Promise.resolve(null),
    ]);
    if (!member) throw new NotFoundException('Member not found');
    if (!plan) throw new NotFoundException('Membership plan not found');

    const totals = calculateInvoiceTotals({
      amount: plan.price,
      gstRate: 5,
      discount: promo ? promo.discountPercent : 0,
      discountType: promo ? 'PERCENTAGE' : 'AMOUNT',
      lateFee: 0,
    });

    const order = await rzp.instance.orders.create({
      amount: Math.max(100, Math.round(totals.totalAmount * 100)),
      currency: 'INR',
      receipt: `QR_REN_${member.memberId}`.slice(0, 32),
      notes: {
        flow: 'PORTAL_RENEW',
        memberId: member.id,
        planId: plan.id,
        ...(promo ? { promoCode: promo.code } : {}),
      },
      payment_capture: true,
    });

    return {
      success: true,
      key: rzp.keyId,
      order,
      summary: {
        planName: plan.name,
        durationInMonths: plan.durationInMonths,
        baseAmount: plan.price,
        promoCode: promo?.code || null,
        discountPercent: promo?.discountPercent || 0,
        discountAmount: totals.discountVal,
        gstRate: totals.gstRate,
        gstAmount: totals.gstAmount,
        totalAmount: totals.totalAmount,
      },
    };
  }

  async createRegisterOrder(dto: PortalRegisterOrderDto) {
    const cleanMobile = String(dto.mobile || '').trim();
    const cleanEmail = dto.email ? String(dto.email).trim() : undefined;
    const last10 = cleanMobile.replace(/\D/g, '').slice(-10);

    const [existingByMobile, existingByEmail, plan, rzp, promo] = await Promise.all([
      this.prisma.member.findFirst({
        where: last10
          ? { OR: [{ mobile: cleanMobile }, { mobile: { endsWith: last10 } }] }
          : { mobile: cleanMobile },
        select: { id: true },
      }),
      cleanEmail
        ? this.prisma.member.findFirst({
            where: { email: { equals: cleanEmail, mode: 'insensitive' } },
            select: { id: true },
          })
        : Promise.resolve(null),
      this.prisma.membershipPlan.findUnique({ where: { id: dto.planId } }),
      this.getRazorpayConfig(),
      dto.promoCode ? this.resolveValidPromo(dto.promoCode) : Promise.resolve(null),
    ]);

    if (existingByMobile) {
      throw new ConflictException(
        'This mobile number is already registered. Please use Lookup & Renew Plan instead.',
      );
    }
    if (existingByEmail) {
      throw new ConflictException(
        'This email is already registered. Please use Lookup & Renew Plan instead.',
      );
    }
    if (!plan) throw new NotFoundException('Membership plan not found');

    const totals = calculateInvoiceTotals({
      amount: plan.price,
      gstRate: 5,
      discount: promo ? promo.discountPercent : 0,
      discountType: promo ? 'PERCENTAGE' : 'AMOUNT',
      lateFee: 0,
    });

    const order = await rzp.instance.orders.create({
      amount: Math.max(100, Math.round(totals.totalAmount * 100)),
      currency: 'INR',
      receipt: `QR_NEW_${Date.now()}`.slice(0, 32),
      notes: {
        flow: 'PORTAL_REGISTER',
        planId: plan.id,
        mobile: cleanMobile,
        ...(promo ? { promoCode: promo.code } : {}),
      },
      payment_capture: true,
    });

    return {
      success: true,
      key: rzp.keyId,
      order,
      summary: {
        planName: plan.name,
        durationInMonths: plan.durationInMonths,
        baseAmount: plan.price,
        promoCode: promo?.code || null,
        discountPercent: promo?.discountPercent || 0,
        discountAmount: totals.discountVal,
        gstRate: totals.gstRate,
        gstAmount: totals.gstAmount,
        totalAmount: totals.totalAmount,
      },
    };
  }

  async verifyAndCompletePayment(dto: PortalVerifyPaymentDto) {
    const { keySecret } = await this.getRazorpayConfig();
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${dto.razorpay_order_id}|${dto.razorpay_payment_id}`)
      .digest('hex');

    if (expected !== dto.razorpay_signature) {
      throw new BadRequestException('Invalid Razorpay payment signature');
    }

    const existingInvoice = await this.prisma.invoice.findFirst({
      where: { razorpayPaymentId: dto.razorpay_payment_id },
      include: {
        member: true,
        subscription: { include: { plan: true } },
        plan: true,
      },
    });
    if (existingInvoice) {
      return {
        success: true,
        alreadyProcessed: true,
        member: existingInvoice.member,
        subscription: existingInvoice.subscription,
        invoice: existingInvoice,
      };
    }

    const plan = await this.prisma.membershipPlan.findUnique({
      where: { id: dto.planId },
    });
    if (!plan) throw new NotFoundException('Membership plan not found');

    const promo = dto.promoCode
      ? await this.resolveValidPromo(dto.promoCode).catch(() => null)
      : null;

    const totals = calculateInvoiceTotals({
      amount: plan.price,
      gstRate: 5,
      discount: promo ? promo.discountPercent : 0,
      discountType: promo ? 'PERCENTAGE' : 'AMOUNT',
      lateFee: 0,
    });

    const completed = await this.prisma.$transaction(
      async (tx) => {
        let member: any;
        let subscription: any;

        if (dto.flow === 'REGISTER') {
          const allMemberIds = await tx.member.findMany({
            select: { memberId: true },
          });
          let maxNum = 0;
          for (const m of allMemberIds) {
            const code = String(m.memberId || '').trim().toUpperCase();
            if (!code.startsWith('AF')) continue;
            const match = code.match(/(\d+)$/);
            if (match) {
              const num = parseInt(match[1], 10);
              if (!Number.isNaN(num) && num > maxNum) maxNum = num;
            }
          }
          const memberId = `AFE-${(maxNum + 1).toString().padStart(3, '0')}`;
          const now = new Date();
          const endDate = addCalendarMonths(now, plan.durationInMonths);

          member = await tx.member.create({
            data: {
              memberId,
              firstName: String(dto.firstName || '').trim(),
              lastName: String(dto.lastName || '').trim() || '-',
              mobile: String(dto.mobile || '').trim(),
              email: dto.email ? String(dto.email).trim() : undefined,
              gender: dto.gender || undefined,
              status: 'ACTIVE',
              joiningDate: now,
              subscriptions: {
                create: {
                  planId: plan.id,
                  startDate: now,
                  endDate,
                  status: 'ACTIVE',
                },
              },
              timeline: {
                create: {
                  event: 'Registered via Office QR Portal',
                  description: `Joined ${plan.name} online via Razorpay.`,
                },
              },
            },
            include: {
              subscriptions: {
                include: { plan: true },
                orderBy: { createdAt: 'desc' },
                take: 1,
              },
            },
          });
          subscription = member.subscriptions[0];
        } else {
          if (!dto.memberId) {
            throw new BadRequestException('memberId is required for renewal');
          }
          const activation = await activateOrRenewMembershipInTx(tx, {
            memberId: dto.memberId,
            planId: plan.id,
            mode: 'EXTEND_EXPIRY',
            actionLabel: 'Renewed via Office QR Portal',
            extraNotes: `Paid online (${dto.razorpay_payment_id})`,
          });
          member = await tx.member.findUnique({
            where: { id: dto.memberId },
          });
          subscription = activation.subscription;
        }

        const invoiceNumber = await generateInvoiceNumber(tx);
        const invoice = await tx.invoice.create({
          data: {
            invoiceNumber,
            memberId: member.id,
            subscriptionId: subscription.id,
            planId: plan.id,
            amount: plan.price,
            gstRate: totals.gstRate,
            gstAmount: totals.gstAmount,
            cgst: totals.cgst,
            sgst: totals.sgst,
            lateFee: 0,
            discount: promo ? promo.discountPercent : 0,
            discountType: promo ? 'PERCENTAGE' : 'AMOUNT',
            totalAmount: totals.totalAmount,
            paidAmount: totals.totalAmount,
            paidDate: new Date(),
            planStartDate: subscription.startDate,
            dueDate: subscription.endDate,
            status: 'PAID',
            paymentMethod: 'RAZORPAY',
            razorpayOrderId: dto.razorpay_order_id,
            razorpayPaymentId: dto.razorpay_payment_id,
            transactionReference: dto.razorpay_payment_id,
            notes: promo
              ? `Office QR Online Payment — ${plan.name} (Promo ${promo.code}: ${promo.discountPercent}% OFF)`
              : `Office QR Online Payment — ${plan.name}`,
          },
          include: {
            member: true,
            subscription: { include: { plan: true } },
            plan: true,
          },
        });

        if (promo) {
          await tx.promoCode.update({
            where: { id: promo.id },
            data: { usageCount: { increment: 1 } },
          });
        }

        return { member, subscription, invoice };
      },
      { maxWait: 10000, timeout: 25000 },
    );

    this.apiCache?.invalidateTags([
      'members',
      'subscriptions',
      'billing',
      'analytics',
      'reports',
    ]);

    if (completed.invoice?.member?.email) {
      void this.billingService
        .sendInvoiceEmail(completed.invoice.id)
        .catch(() => {});
    }

    return {
      success: true,
      member: {
        id: completed.member.id,
        memberId: completed.member.memberId,
        firstName: completed.member.firstName,
        lastName: completed.member.lastName,
        email: completed.member.email,
        status: completed.member.status,
      },
      subscription: completed.subscription,
      invoice: completed.invoice,
    };
  }
}
