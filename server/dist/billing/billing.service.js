"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingService = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = __importStar(require("bcrypt"));
const prisma_service_1 = require("../prisma/prisma.service");
const pdf_service_1 = require("./pdf.service");
const email_service_1 = require("./email.service");
const prisma_selects_1 = require("../common/prisma-selects");
const membership_renewal_helper_1 = require("../common/membership-renewal.helper");
const razorpay_1 = __importDefault(require("razorpay"));
const crypto = __importStar(require("crypto"));
let BillingService = class BillingService {
    prisma;
    pdfService;
    emailService;
    constructor(prisma, pdfService, emailService) {
        this.prisma = prisma;
        this.pdfService = pdfService;
        this.emailService = emailService;
    }
    async createInvoice(data) {
        const totals = (0, membership_renewal_helper_1.calculateInvoiceTotals)({
            amount: data.amount,
            gstRate: data.gstRate,
            discount: data.discount,
            discountType: data.discountType,
            lateFee: data.lateFee,
        });
        const normalizedStatus = (data.status || 'PENDING').toUpperCase();
        let paidAmount = Number(data.paidAmount || 0);
        if (normalizedStatus === 'PAID' && paidAmount === 0) {
            paidAmount = totals.totalAmount;
        }
        const recentDuplicate = await this.prisma.invoice.findFirst({
            where: {
                memberId: data.memberId,
                planId: data.planId || null,
                amount: data.amount,
                status: normalizedStatus,
                createdAt: { gte: new Date(Date.now() - 20_000) },
            },
            include: {
                member: {
                    include: {
                        subscriptions: {
                            where: { status: { not: 'CANCELLED' } },
                            take: 1,
                            orderBy: { endDate: 'desc' },
                        },
                    },
                },
                subscription: { include: { plan: true } },
                plan: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        if (recentDuplicate) {
            return {
                ...recentDuplicate,
                _duplicatePrevented: true,
                _emailStatus: recentDuplicate.member?.email
                    ? { sent: true, email: recentDuplicate.member.email }
                    : { sent: false, reason: 'NO_EMAIL' },
            };
        }
        const parsedInvoiceDate = (0, membership_renewal_helper_1.parseCalendarDate)(data.invoiceDate);
        const parsedPlanStart = (0, membership_renewal_helper_1.parseCalendarDate)(data.planStartDate, 5);
        const parsedDueDate = (0, membership_renewal_helper_1.parseCalendarDate)(data.planEndDate || data.dueDate) || new Date();
        const invoice = await this.prisma.$transaction(async (tx) => {
            const invoiceNumber = await (0, membership_renewal_helper_1.generateInvoiceNumber)(tx);
            let resolvedSubscriptionId = data.subscriptionId || null;
            let resolvedPlanStart = parsedPlanStart || null;
            let resolvedDueDate = parsedDueDate;
            if (normalizedStatus === 'PAID' && data.planId && !resolvedSubscriptionId) {
                const activation = await (0, membership_renewal_helper_1.activateOrRenewMembershipInTx)(tx, {
                    memberId: data.memberId,
                    planId: data.planId,
                    mode: parsedPlanStart ? 'CUSTOM_DATE' : 'EXTEND_EXPIRY',
                    startDate: parsedPlanStart || undefined,
                    actionLabel: 'Membership Activated via Invoice',
                    extraNotes: `Invoice ${invoiceNumber}`,
                });
                resolvedSubscriptionId = activation.subscription.id;
                resolvedPlanStart = new Date(activation.subscription.startDate);
                if (parsedPlanStart && (data.planEndDate || data.dueDate)) {
                    resolvedDueDate = parsedDueDate;
                    if (Math.abs(new Date(activation.subscription.endDate).getTime() - resolvedDueDate.getTime()) > 1000 * 60 * 60 * 12) {
                        await tx.memberSubscription.update({
                            where: { id: resolvedSubscriptionId },
                            data: { endDate: resolvedDueDate },
                        });
                    }
                }
                else {
                    resolvedDueDate = new Date(activation.subscription.endDate);
                }
            }
            const created = await tx.invoice.create({
                data: {
                    invoiceNumber,
                    memberId: data.memberId,
                    subscriptionId: resolvedSubscriptionId,
                    planId: data.planId || null,
                    memberGstNumber: data.memberGstNumber,
                    memberPanNumber: data.memberPanNumber,
                    memberAddress: data.memberAddress,
                    amount: data.amount,
                    gstRate: totals.gstRate,
                    gstAmount: totals.gstAmount,
                    cgst: totals.cgst,
                    sgst: totals.sgst,
                    lateFee: data.lateFee || 0,
                    discount: data.discount || 0,
                    discountType: data.discountType || 'AMOUNT',
                    totalAmount: totals.totalAmount,
                    paidAmount,
                    paidDate: normalizedStatus === 'PAID' ? parsedInvoiceDate || new Date() : null,
                    planStartDate: resolvedPlanStart,
                    dueDate: resolvedDueDate,
                    ...(parsedInvoiceDate ? { createdAt: parsedInvoiceDate } : {}),
                    status: normalizedStatus,
                    paymentMethod: data.paymentMethod,
                    notes: data.notes,
                },
                include: {
                    member: {
                        include: {
                            subscriptions: {
                                where: { status: { not: 'CANCELLED' } },
                                take: 1,
                                orderBy: { endDate: 'desc' },
                            },
                        },
                    },
                    subscription: { include: { plan: true } },
                    plan: true,
                },
            });
            if (data.trainerId && Number(data.commissionPercentage || 0) > 0 && totals.totalAmount > 0) {
                const pct = Number(data.commissionPercentage);
                const commissionAmt = (totals.totalAmount * pct) / 100;
                const now = new Date();
                await tx.trainerCommission.create({
                    data: {
                        trainerId: data.trainerId,
                        sourceId: created.id,
                        amount: commissionAmt,
                        status: 'PENDING',
                        month: now.getMonth() + 1,
                        year: now.getFullYear(),
                    },
                });
            }
            return created;
        }, { maxWait: 10000, timeout: 25000 });
        let _emailStatus;
        if (invoice.member?.email) {
            _emailStatus = { sent: true, queued: true, email: invoice.member.email };
            void this.sendInvoiceEmail(invoice.id).catch((err) => {
                console.warn('Auto invoice email skipped/failed:', err?.message || err);
            });
        }
        else {
            _emailStatus = { sent: false, reason: 'NO_EMAIL' };
        }
        return { ...invoice, _emailStatus };
    }
    async getInvoices() {
        return this.prisma.invoice.findMany({
            include: {
                member: {
                    select: {
                        id: true,
                        memberId: true,
                        firstName: true,
                        lastName: true,
                        mobile: true,
                        altMobile: true,
                        email: true,
                        gstNumber: true,
                        panNumber: true,
                        status: true,
                        subscriptions: {
                            where: { status: { not: 'CANCELLED' } },
                            take: 1,
                            orderBy: { endDate: 'desc' },
                            select: {
                                id: true,
                                status: true,
                                startDate: true,
                                endDate: true,
                                planId: true,
                            },
                        },
                    },
                },
                subscription: {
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
                plan: {
                    select: {
                        id: true,
                        name: true,
                        durationInMonths: true,
                        price: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async getInvoiceById(id) {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id },
            include: {
                member: true,
                subscription: {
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
                plan: {
                    select: {
                        id: true,
                        name: true,
                        durationInMonths: true,
                        price: true,
                    },
                },
            },
        });
        if (!invoice)
            throw new common_1.NotFoundException('Invoice not found');
        return invoice;
    }
    async updateInvoice(id, data) {
        const existing = await this.getInvoiceById(id);
        const amount = data.amount ?? existing.amount;
        const gstRate = data.gstRate ?? existing.gstRate ?? 5;
        const discount = data.discount ?? existing.discount;
        const discountType = data.discountType ?? existing.discountType ?? 'AMOUNT';
        const lateFee = data.lateFee ?? existing.lateFee;
        const totals = (0, membership_renewal_helper_1.calculateInvoiceTotals)({
            amount,
            gstRate,
            discount,
            discountType,
            lateFee,
        });
        const status = data.status ? data.status.toUpperCase() : existing.status;
        let paidAmount = data.paidAmount ?? existing.paidAmount;
        if (status === 'PAID' && (data.paidAmount === undefined || paidAmount < totals.totalAmount)) {
            paidAmount = totals.totalAmount;
        }
        const effectivePlanId = data.planId !== undefined ? data.planId || null : existing.planId;
        const parsedInvoiceDate = (0, membership_renewal_helper_1.parseCalendarDate)(data.invoiceDate || data.createdAt);
        const parsedDueDate = (0, membership_renewal_helper_1.parseCalendarDate)(data.dueDate);
        const parsedPlanStart = (0, membership_renewal_helper_1.parseCalendarDate)(data.planStartDate, 5);
        const parsedPlanEnd = (0, membership_renewal_helper_1.parseCalendarDate)(data.planEndDate);
        return this.prisma.$transaction(async (tx) => {
            let resolvedSubscriptionId = existing.subscriptionId;
            let nextDueDate = parsedPlanEnd || parsedDueDate || existing.dueDate;
            if (status === 'PAID' &&
                existing.status !== 'PAID' &&
                effectivePlanId &&
                !resolvedSubscriptionId) {
                const activation = await (0, membership_renewal_helper_1.activateOrRenewMembershipInTx)(tx, {
                    memberId: existing.memberId,
                    planId: effectivePlanId,
                    mode: parsedPlanStart ? 'CUSTOM_DATE' : 'EXTEND_EXPIRY',
                    startDate: parsedPlanStart || undefined,
                    actionLabel: 'Membership Renewed via Invoice Payment',
                    extraNotes: `Invoice ${existing.invoiceNumber}`,
                });
                resolvedSubscriptionId = activation.subscription.id;
                if (parsedPlanEnd || parsedDueDate) {
                    const customEnd = parsedPlanEnd || parsedDueDate;
                    await tx.memberSubscription.update({
                        where: { id: resolvedSubscriptionId },
                        data: { endDate: customEnd },
                    });
                    nextDueDate = customEnd;
                }
                else {
                    nextDueDate = new Date(activation.subscription.endDate);
                }
            }
            else if (resolvedSubscriptionId &&
                (data.planId !== undefined ||
                    data.status !== undefined ||
                    parsedPlanStart ||
                    parsedPlanEnd ||
                    parsedDueDate)) {
                const targetPlan = effectivePlanId
                    ? await tx.membershipPlan.findUnique({ where: { id: effectivePlanId } })
                    : existing.subscription?.plan || existing.plan || null;
                const planMonths = Math.max(1, Number(targetPlan?.durationInMonths || 1));
                const nextSubStart = parsedPlanStart ||
                    (existing.subscription?.startDate
                        ? new Date(existing.subscription.startDate)
                        : new Date(existing.createdAt));
                let nextSubEnd = parsedPlanEnd || parsedDueDate;
                if (!nextSubEnd) {
                    if (parsedPlanStart || (effectivePlanId && effectivePlanId !== existing.planId)) {
                        nextSubEnd = (0, membership_renewal_helper_1.addCalendarMonths)(nextSubStart, planMonths);
                    }
                    else if (existing.subscription?.endDate) {
                        nextSubEnd = new Date(existing.subscription.endDate);
                    }
                    else {
                        nextSubEnd = existing.dueDate;
                    }
                }
                const startOfToday = new Date();
                startOfToday.setUTCHours(0, 0, 0, 0);
                const nextSubStatus = status === 'PAID'
                    ? nextSubEnd >= startOfToday
                        ? 'ACTIVE'
                        : 'EXPIRED'
                    : existing.status === 'PAID'
                        ? 'CANCELLED'
                        : undefined;
                await tx.memberSubscription.update({
                    where: { id: resolvedSubscriptionId },
                    data: {
                        ...(effectivePlanId ? { planId: effectivePlanId } : {}),
                        startDate: nextSubStart,
                        endDate: nextSubEnd,
                        ...(nextSubStatus
                            ? {
                                status: nextSubStatus,
                                ...(nextSubStatus === 'ACTIVE' ? { isFrozen: false } : {}),
                            }
                            : {}),
                    },
                });
                if (nextSubStatus === 'ACTIVE') {
                    await tx.member.update({
                        where: { id: existing.memberId },
                        data: { status: 'ACTIVE' },
                    });
                }
                else if (nextSubStatus === 'EXPIRED' || nextSubStatus === 'CANCELLED') {
                    await (0, membership_renewal_helper_1.syncExpiredSubscriptionsInDb)(tx);
                }
                nextDueDate = nextSubEnd;
            }
            return tx.invoice.update({
                where: { id },
                data: {
                    planId: effectivePlanId,
                    subscriptionId: resolvedSubscriptionId,
                    memberGstNumber: data.memberGstNumber ?? existing.memberGstNumber,
                    memberPanNumber: data.memberPanNumber ?? existing.memberPanNumber,
                    memberAddress: data.memberAddress ?? existing.memberAddress,
                    amount,
                    gstRate: totals.gstRate,
                    gstAmount: totals.gstAmount,
                    cgst: totals.cgst,
                    sgst: totals.sgst,
                    lateFee,
                    discount,
                    discountType,
                    totalAmount: totals.totalAmount,
                    paidAmount,
                    status,
                    ...(parsedInvoiceDate ? { createdAt: parsedInvoiceDate } : {}),
                    paidDate: status === 'PAID' && !existing.paidDate
                        ? parsedInvoiceDate || new Date()
                        : parsedInvoiceDate && status === 'PAID'
                            ? parsedInvoiceDate
                            : existing.paidDate,
                    dueDate: nextDueDate,
                    planStartDate: parsedPlanStart || existing.planStartDate || undefined,
                    paymentMethod: data.paymentMethod ?? existing.paymentMethod,
                    notes: data.notes ?? existing.notes,
                },
                include: {
                    member: {
                        select: { ...prisma_selects_1.SLIM_MEMBER_SELECT, gstNumber: true, panNumber: true },
                    },
                    subscription: { include: { plan: true } },
                    plan: true,
                },
            });
        }, { maxWait: 10000, timeout: 25000 });
    }
    async payInvoice(id, payInvoiceDto) {
        const invoice = await this.getInvoiceById(id);
        if (invoice.status === 'PAID') {
            throw new common_1.BadRequestException('Invoice is already fully paid');
        }
        const effectiveTotal = invoice.totalAmount > 0 ? invoice.totalAmount : invoice.amount;
        const remaining = Math.max(0, effectiveTotal - (invoice.paidAmount || 0));
        const paymentAmt = payInvoiceDto.amount !== undefined && payInvoiceDto.amount > 0
            ? Math.min(payInvoiceDto.amount, remaining)
            : remaining;
        const newPaidAmount = (invoice.paidAmount || 0) + paymentAmt;
        const newStatus = newPaidAmount >= effectiveTotal - 0.01 ? 'PAID' : 'PARTIAL';
        const updated = await this.prisma.$transaction(async (tx) => {
            let resolvedSubscriptionId = invoice.subscriptionId;
            let resolvedDueDate = invoice.dueDate;
            if (newStatus === 'PAID' && invoice.planId && !resolvedSubscriptionId) {
                const savedStart = invoice.planStartDate
                    ? new Date(invoice.planStartDate)
                    : undefined;
                const activation = await (0, membership_renewal_helper_1.activateOrRenewMembershipInTx)(tx, {
                    memberId: invoice.memberId,
                    planId: invoice.planId,
                    mode: savedStart ? 'CUSTOM_DATE' : 'EXTEND_EXPIRY',
                    startDate: savedStart,
                    actionLabel: 'Membership Renewed via Invoice Payment',
                    extraNotes: `Invoice ${invoice.invoiceNumber}`,
                });
                resolvedSubscriptionId = activation.subscription.id;
                if (savedStart && invoice.dueDate) {
                    await tx.memberSubscription.update({
                        where: { id: resolvedSubscriptionId },
                        data: { endDate: new Date(invoice.dueDate) },
                    });
                    resolvedDueDate = new Date(invoice.dueDate);
                }
                else {
                    resolvedDueDate = new Date(activation.subscription.endDate);
                }
            }
            else if (newStatus === 'PAID' && resolvedSubscriptionId) {
                const startOfToday = new Date();
                startOfToday.setUTCHours(0, 0, 0, 0);
                const linkedSub = await tx.memberSubscription.findUnique({
                    where: { id: resolvedSubscriptionId },
                    select: { id: true, endDate: true },
                });
                if (linkedSub && new Date(linkedSub.endDate) >= startOfToday) {
                    await tx.memberSubscription.update({
                        where: { id: linkedSub.id },
                        data: { status: 'ACTIVE', isFrozen: false },
                    });
                    await tx.member.update({
                        where: { id: invoice.memberId },
                        data: { status: 'ACTIVE' },
                    });
                }
            }
            return tx.invoice.update({
                where: { id },
                data: {
                    status: newStatus,
                    subscriptionId: resolvedSubscriptionId,
                    dueDate: resolvedDueDate,
                    paidAmount: newPaidAmount,
                    paidDate: new Date(),
                    paymentMethod: payInvoiceDto.paymentMethod,
                    transactionReference: payInvoiceDto.transactionReference,
                    razorpayOrderId: payInvoiceDto.razorpayOrderId ?? invoice.razorpayOrderId,
                    razorpayPaymentId: payInvoiceDto.razorpayPaymentId ?? invoice.razorpayPaymentId,
                },
                include: {
                    member: {
                        select: { ...prisma_selects_1.SLIM_MEMBER_SELECT, gstNumber: true, panNumber: true },
                    },
                    subscription: { include: { plan: true } },
                    plan: true,
                },
            });
        }, { maxWait: 10000, timeout: 25000 });
        if (updated.member?.email) {
            this.sendInvoiceEmail(updated.id).catch((err) => {
                console.warn('Auto payment receipt email skipped/failed:', err?.message || err);
            });
        }
        return updated;
    }
    async deleteInvoice(id) {
        const existing = await this.prisma.invoice.findUnique({
            where: { id },
            select: { id: true, subscriptionId: true },
        });
        if (!existing)
            throw new common_1.NotFoundException('Invoice not found');
        await this.prisma.$transaction(async (tx) => {
            await tx.trainerCommission.deleteMany({
                where: { sourceId: id },
            });
            await tx.invoice.delete({ where: { id } });
            if (existing.subscriptionId) {
                await tx.memberSubscription.updateMany({
                    where: { id: existing.subscriptionId, status: { in: ['ACTIVE', 'FROZEN'] } },
                    data: { status: 'CANCELLED', isFrozen: false },
                });
            }
            await (0, membership_renewal_helper_1.syncExpiredSubscriptionsInDb)(tx);
        });
        return { success: true, message: 'Invoice deleted successfully' };
    }
    async getBillingSummary() {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const tomorrowStart = new Date(todayStart);
        tomorrowStart.setDate(tomorrowStart.getDate() + 1);
        const [allInvoices, todayInvoices, overdueCount] = await Promise.all([
            this.prisma.invoice.findMany({
                select: { status: true, totalAmount: true, amount: true, paidAmount: true },
            }),
            this.prisma.invoice.findMany({
                where: { paidDate: { gte: todayStart, lt: tomorrowStart } },
                select: { status: true, totalAmount: true, amount: true, paidAmount: true },
            }),
            this.prisma.invoice.count({ where: { status: 'OVERDUE' } }),
        ]);
        const resolveEffectiveTotal = (inv) => inv.totalAmount > 0 ? inv.totalAmount : inv.amount || 0;
        const resolveEffectivePaid = (inv) => String(inv.status || '').toUpperCase() === 'PAID'
            ? resolveEffectiveTotal(inv)
            : Number(inv.paidAmount || 0);
        const totalRevenue = allInvoices.reduce((sum, inv) => sum + resolveEffectivePaid(inv), 0);
        const todayCollections = todayInvoices.reduce((sum, inv) => sum + resolveEffectivePaid(inv), 0);
        const pendingAmount = allInvoices
            .filter((inv) => ['PENDING', 'PARTIAL', 'OVERDUE'].includes(String(inv.status || '').toUpperCase()))
            .reduce((sum, inv) => {
            const total = resolveEffectiveTotal(inv);
            return sum + Math.max(0, total - resolveEffectivePaid(inv));
        }, 0);
        return {
            totalRevenue,
            todayCollections,
            pendingAmount,
            overdueCount,
        };
    }
    async generatePdfBuffer(id) {
        const invoice = await this.getInvoiceById(id);
        const settings = await this.prisma.companySettings.findFirst();
        const buffer = await this.pdfService.generateInvoicePdf(invoice, settings);
        const filename = `Invoice_${invoice.invoiceNumber || invoice.id.slice(0, 8)}.pdf`;
        return { buffer, filename };
    }
    async getRazorpayStatus() {
        const settings = await this.prisma.companySettings.findFirst({
            select: {
                razorpayKeyId: true,
                razorpayKeySecret: true,
            },
        });
        const keyId = settings?.razorpayKeyId || process.env.RAZORPAY_KEY_ID;
        const keySecret = settings?.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;
        const configured = Boolean(keyId && keySecret);
        return {
            configured,
            mode: !configured
                ? 'NOT_CONFIGURED'
                : String(keyId).startsWith('rzp_live_')
                    ? 'LIVE'
                    : 'TEST',
        };
    }
    async getRazorpayConfig() {
        const settings = await this.prisma.companySettings.findFirst({
            where: {
                razorpayKeyId: { not: null },
                razorpayKeySecret: { not: null },
            },
        });
        const keyId = settings?.razorpayKeyId || process.env.RAZORPAY_KEY_ID;
        const keySecret = settings?.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;
        if (!keyId || !keySecret) {
            throw new common_1.BadRequestException('Razorpay keys are not configured in Company Settings or environment variables');
        }
        return {
            keyId,
            keySecret,
            instance: new razorpay_1.default({ key_id: keyId, key_secret: keySecret }),
        };
    }
    async createRazorpayOrder(invoiceId) {
        const invoice = await this.getInvoiceById(invoiceId);
        if (invoice.status === 'PAID') {
            throw new common_1.BadRequestException('Invoice is already paid');
        }
        const effectiveTotal = invoice.totalAmount > 0 ? invoice.totalAmount : invoice.amount;
        const balanceDue = Math.max(0, effectiveTotal - (invoice.paidAmount || 0));
        if (balanceDue <= 0) {
            throw new common_1.BadRequestException('No balance due on this invoice');
        }
        const { keyId, instance } = await this.getRazorpayConfig();
        const order = await instance.orders.create({
            amount: Math.round(balanceDue * 100),
            currency: 'INR',
            receipt: invoice.invoiceNumber || invoice.id.slice(0, 20),
            payment_capture: true,
        });
        await this.prisma.invoice.update({
            where: { id: invoiceId },
            data: { razorpayOrderId: order.id },
        });
        return { success: true, order, key: keyId };
    }
    async verifyRazorpayPayment(body) {
        const { keySecret } = await this.getRazorpayConfig();
        const expected = crypto
            .createHmac('sha256', keySecret)
            .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
            .digest('hex');
        if (expected !== body.razorpay_signature) {
            throw new common_1.BadRequestException('Invalid Razorpay payment signature');
        }
        const invoice = await this.payInvoice(body.invoiceId, {
            paymentMethod: 'RAZORPAY',
            razorpayOrderId: body.razorpay_order_id,
            razorpayPaymentId: body.razorpay_payment_id,
            transactionReference: body.razorpay_payment_id,
        });
        return { success: true, message: 'Payment verified successfully', invoice };
    }
    async sendInvoiceEmail(id, overrideEmail, saveToMember = true) {
        const [invoice, settings] = await Promise.all([
            this.getInvoiceById(id),
            this.prisma.companySettings.findFirst(),
        ]);
        const cleanOverride = overrideEmail?.trim();
        const targetEmail = cleanOverride || invoice.member?.email?.trim() || '';
        if (!targetEmail) {
            throw new common_1.BadRequestException('Member does not have an email address. Please enter a client email to send.');
        }
        let savedToMember = false;
        if (cleanOverride &&
            saveToMember &&
            invoice.memberId &&
            cleanOverride !== invoice.member?.email) {
            try {
                await this.prisma.member.update({
                    where: { id: invoice.memberId },
                    data: { email: cleanOverride },
                });
                savedToMember = true;
            }
            catch (err) {
                if (err?.code !== 'P2002') {
                    throw err;
                }
            }
        }
        const buffer = await this.pdfService.generateInvoicePdf(invoice, settings);
        const filename = `Invoice_${invoice.invoiceNumber || invoice.id.slice(0, 8)}.pdf`;
        const result = await this.emailService.sendInvoiceEmail({
            ...invoice,
            member: invoice.member ? { ...invoice.member, email: targetEmail } : invoice.member,
        }, buffer, filename);
        return {
            ...result,
            email: targetEmail,
            savedToMember,
        };
    }
    async verifyRevenuePin(userId, pin) {
        const cleanPin = String(pin || '').trim();
        if (!cleanPin)
            throw new common_1.BadRequestException('PIN is required');
        const emp = await this.prisma.employee.findUnique({ where: { userId } });
        if (emp?.hashedPin) {
            const match = await bcrypt.compare(cleanPin, emp.hashedPin);
            if (!match)
                throw new common_1.BadRequestException('Incorrect PIN');
            return { valid: true };
        }
        const ownerWithPin = await this.prisma.employee.findFirst({
            where: {
                hashedPin: { not: null },
                user: { userRoles: { some: { role: { name: 'OWNER' } } } },
            },
            select: { hashedPin: true },
        });
        if (ownerWithPin?.hashedPin) {
            const match = await bcrypt.compare(cleanPin, ownerWithPin.hashedPin);
            if (!match)
                throw new common_1.BadRequestException('Incorrect PIN');
            return { valid: true };
        }
        if (cleanPin !== '0000') {
            throw new common_1.BadRequestException('Incorrect PIN');
        }
        return { valid: true };
    }
    async changeRevenuePin(userId, currentPin, newPin) {
        const cleanNew = String(newPin || '').trim();
        if (!/^\d{4,6}$/.test(cleanNew)) {
            throw new common_1.BadRequestException('New PIN must be 4 to 6 digits');
        }
        await this.verifyRevenuePin(userId, currentPin);
        const emp = await this.prisma.employee.findUnique({ where: { userId } });
        if (!emp)
            throw new common_1.NotFoundException('Employee profile not found');
        const hashedPin = await bcrypt.hash(cleanNew, 10);
        await this.prisma.employee.update({
            where: { id: emp.id },
            data: { hashedPin },
        });
        return { success: true, message: 'PIN updated successfully' };
    }
    async resetRevenuePin(userId, accountPassword, newPin) {
        const cleanNew = String(newPin || '').trim();
        if (!/^\d{4}$/.test(cleanNew)) {
            throw new common_1.BadRequestException('Revenue PIN must be exactly 4 digits');
        }
        if (!accountPassword) {
            throw new common_1.BadRequestException('Account password is required');
        }
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user?.password) {
            throw new common_1.NotFoundException('User account not found');
        }
        const passwordMatches = await bcrypt.compare(String(accountPassword), user.password);
        if (!passwordMatches) {
            throw new common_1.BadRequestException('Incorrect account password');
        }
        const emp = await this.prisma.employee.findUnique({ where: { userId } });
        if (!emp)
            throw new common_1.NotFoundException('Employee profile not found');
        const hashedPin = await bcrypt.hash(cleanNew, 10);
        await this.prisma.employee.update({
            where: { id: emp.id },
            data: { hashedPin },
        });
        return {
            success: true,
            message: '4-digit Revenue PIN updated successfully',
        };
    }
};
exports.BillingService = BillingService;
exports.BillingService = BillingService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        pdf_service_1.PdfService,
        email_service_1.EmailService])
], BillingService);
//# sourceMappingURL=billing.service.js.map