"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var SubscriptionsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionsService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const prisma_service_1 = require("../prisma/prisma.service");
const prisma_selects_1 = require("../common/prisma-selects");
const billing_service_1 = require("../billing/billing.service");
const membership_renewal_helper_1 = require("../common/membership-renewal.helper");
let SubscriptionsService = SubscriptionsService_1 = class SubscriptionsService {
    prisma;
    billingService;
    logger = new common_1.Logger(SubscriptionsService_1.name);
    constructor(prisma, billingService) {
        this.prisma = prisma;
        this.billingService = billingService;
    }
    async createPlan(data) {
        return this.prisma.membershipPlan.create({ data });
    }
    async getPlans() {
        return this.prisma.membershipPlan.findMany({
            orderBy: [{ durationInMonths: 'asc' }, { price: 'asc' }],
        });
    }
    async getPlanById(id) {
        const plan = await this.prisma.membershipPlan.findUnique({ where: { id } });
        if (!plan)
            throw new common_1.NotFoundException('Plan not found');
        return plan;
    }
    async updatePlan(id, data) {
        return this.prisma.membershipPlan.update({
            where: { id },
            data,
        });
    }
    async deletePlan(id) {
        return this.prisma.membershipPlan.delete({ where: { id } });
    }
    async assignPlan(data, userId) {
        return this.prisma.$transaction(async (tx) => {
            const startDate = new Date(data.startDate);
            const endDate = new Date(data.endDate);
            if (data.status === 'ACTIVE') {
                await tx.memberSubscription.updateMany({
                    where: {
                        memberId: data.memberId,
                        status: { in: ['ACTIVE', 'FROZEN'] },
                    },
                    data: { status: 'CANCELLED', isFrozen: false },
                });
            }
            const subscription = await tx.memberSubscription.create({
                data: {
                    memberId: data.memberId,
                    planId: data.planId,
                    startDate,
                    endDate,
                    status: data.status,
                },
                include: { plan: true },
            });
            if (data.status === 'ACTIVE') {
                const member = await tx.member.findUnique({
                    where: { id: data.memberId },
                    select: { id: true, status: true },
                });
                if (member && member.status !== 'ACTIVE') {
                    await tx.member.update({
                        where: { id: member.id },
                        data: { status: 'ACTIVE' },
                    });
                    if (userId) {
                        await tx.memberStatusHistory.create({
                            data: {
                                memberId: member.id,
                                oldStatus: member.status,
                                newStatus: 'ACTIVE',
                                reason: 'Plan Assigned',
                                changedById: userId,
                            },
                        });
                    }
                }
                await tx.memberTimeline.create({
                    data: {
                        memberId: data.memberId,
                        event: 'Membership Assigned',
                        description: `${subscription.plan?.name || 'Plan'} assigned until ${endDate.toLocaleDateString('en-IN')}`,
                    },
                });
            }
            return subscription;
        });
    }
    async renewSubscription(dto, userId) {
        const shouldCreateInvoice = dto.createInvoice !== false;
        const recentSub = await this.prisma.memberSubscription.findFirst({
            where: {
                memberId: dto.memberId,
                planId: dto.planId,
                createdAt: { gte: new Date(Date.now() - 20_000) },
            },
            include: { plan: true },
            orderBy: { createdAt: 'desc' },
        });
        if (recentSub) {
            const existingInv = await this.prisma.invoice.findFirst({
                where: { subscriptionId: recentSub.id },
                include: {
                    member: { select: prisma_selects_1.SLIM_MEMBER_SELECT },
                    subscription: { include: { plan: true } },
                    plan: true,
                },
                orderBy: { createdAt: 'desc' },
            });
            return {
                subscription: recentSub,
                previousSubscription: null,
                isPlanChange: false,
                memberStatusUpdated: false,
                invoice: existingInv,
                _duplicatePrevented: true,
            };
        }
        const result = await this.prisma.$transaction(async (tx) => {
            const activation = await (0, membership_renewal_helper_1.activateOrRenewMembershipInTx)(tx, {
                memberId: dto.memberId,
                planId: dto.planId,
                mode: dto.mode || 'EXTEND_EXPIRY',
                startDate: dto.startDate,
                customDurationMonths: dto.customDurationMonths,
                performedByUserId: userId || null,
                extraNotes: dto.notes || null,
            });
            let invoice = null;
            if (shouldCreateInvoice) {
                const [member, primaryAddress] = await Promise.all([
                    tx.member.findUnique({
                        where: { id: dto.memberId },
                        select: {
                            id: true,
                            email: true,
                            gstNumber: true,
                            panNumber: true,
                        },
                    }),
                    tx.memberAddress.findFirst({
                        where: { memberId: dto.memberId },
                        orderBy: { createdAt: 'asc' },
                    }),
                ]);
                const plan = activation.subscription.plan;
                const baseAmount = dto.amount !== undefined ? Number(dto.amount) : Number(plan?.price || 0);
                const totals = (0, membership_renewal_helper_1.calculateInvoiceTotals)({
                    amount: baseAmount,
                    gstRate: dto.gstRate ?? 5,
                    discount: dto.discount ?? 0,
                    discountType: dto.discountType || 'AMOUNT',
                    lateFee: dto.lateFee ?? 0,
                });
                const normalizedPaymentStatus = (dto.paymentStatus || 'PAID').toUpperCase();
                let paidAmount = Number(dto.paidAmount || 0);
                if (normalizedPaymentStatus === 'PAID' && paidAmount === 0) {
                    paidAmount = totals.totalAmount;
                }
                else if (normalizedPaymentStatus === 'PENDING') {
                    paidAmount = 0;
                }
                else if (paidAmount > totals.totalAmount) {
                    paidAmount = totals.totalAmount;
                }
                const effectiveStatus = paidAmount >= totals.totalAmount - 0.01 && totals.totalAmount > 0
                    ? 'PAID'
                    : normalizedPaymentStatus === 'PAID'
                        ? 'PAID'
                        : paidAmount > 0
                            ? 'PARTIAL'
                            : 'PENDING';
                const formattedAddress = primaryAddress
                    ? [
                        primaryAddress.addressLine,
                        primaryAddress.city,
                        primaryAddress.state,
                        primaryAddress.postalCode,
                    ]
                        .filter(Boolean)
                        .join(', ')
                    : undefined;
                const invoiceNumber = await (0, membership_renewal_helper_1.generateInvoiceNumber)(tx);
                const defaultNote = activation.isPlanChange
                    ? `Plan Change: ${activation.previousSubscription?.plan?.name || 'Previous'} -> ${plan?.name || 'Plan'}`
                    : `Membership Renewal: ${plan?.name || 'Plan'}`;
                invoice = await tx.invoice.create({
                    data: {
                        invoiceNumber,
                        memberId: dto.memberId,
                        subscriptionId: activation.subscription.id,
                        planId: dto.planId,
                        memberGstNumber: member?.gstNumber || undefined,
                        memberPanNumber: member?.panNumber || undefined,
                        memberAddress: formattedAddress,
                        amount: baseAmount,
                        gstRate: totals.gstRate,
                        gstAmount: totals.gstAmount,
                        cgst: totals.cgst,
                        sgst: totals.sgst,
                        lateFee: Number(dto.lateFee || 0),
                        discount: Number(dto.discount || 0),
                        discountType: dto.discountType || 'AMOUNT',
                        totalAmount: totals.totalAmount,
                        paidAmount,
                        paidDate: effectiveStatus === 'PAID' ? new Date() : null,
                        planStartDate: activation.subscription.startDate,
                        dueDate: activation.subscription.endDate,
                        status: effectiveStatus,
                        paymentMethod: dto.paymentMethod || 'CASH',
                        transactionReference: dto.transactionReference || undefined,
                        notes: dto.notes ? `${defaultNote} (${dto.notes})` : defaultNote,
                    },
                    include: {
                        member: { select: prisma_selects_1.SLIM_MEMBER_SELECT },
                        subscription: { include: { plan: true } },
                        plan: true,
                    },
                });
                if (dto.trainerId &&
                    Number(dto.commissionPercentage || 0) > 0 &&
                    totals.totalAmount > 0) {
                    const commissionAmt = (totals.totalAmount * Number(dto.commissionPercentage)) / 100;
                    const now = new Date();
                    await tx.trainerCommission.create({
                        data: {
                            trainerId: dto.trainerId,
                            sourceId: invoice.id,
                            amount: commissionAmt,
                            status: 'PENDING',
                            month: now.getMonth() + 1,
                            year: now.getFullYear(),
                        },
                    });
                }
            }
            return {
                subscription: activation.subscription,
                previousSubscription: activation.previousSubscription,
                isPlanChange: activation.isPlanChange,
                memberStatusUpdated: activation.memberStatusUpdated,
                invoice,
            };
        }, { maxWait: 10000, timeout: 25000 });
        if (dto.sendEmail !== false && result.invoice?.id && result.invoice?.member?.email) {
            this.billingService.sendInvoiceEmail(result.invoice.id).catch((err) => {
                this.logger.warn(`Auto renewal invoice email failed for ${result.invoice.invoiceNumber}: ${err?.message || err}`);
            });
        }
        return result;
    }
    async syncExpiredSubscriptions() {
        return (0, membership_renewal_helper_1.syncExpiredSubscriptionsInDb)(this.prisma);
    }
    async handleHourlyExpirySync() {
        try {
            const res = await this.syncExpiredSubscriptions();
            if (res.expiredSubscriptionsCount > 0 || res.expiredMembersCount > 0) {
                this.logger.log(`Hourly expiry sync: ${res.expiredSubscriptionsCount} subscriptions, ${res.expiredMembersCount} members marked EXPIRED`);
            }
        }
        catch (err) {
            this.logger.error('Hourly expiry sync failed', err);
        }
    }
    async getSubscriptions() {
        return this.prisma.memberSubscription.findMany({
            include: {
                member: { select: prisma_selects_1.SLIM_MEMBER_SELECT },
                plan: true,
            },
            orderBy: [{ endDate: 'desc' }, { startDate: 'desc' }],
        });
    }
};
exports.SubscriptionsService = SubscriptionsService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_HOUR),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SubscriptionsService.prototype, "handleHourlyExpirySync", null);
exports.SubscriptionsService = SubscriptionsService = SubscriptionsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        billing_service_1.BillingService])
], SubscriptionsService);
//# sourceMappingURL=subscriptions.service.js.map