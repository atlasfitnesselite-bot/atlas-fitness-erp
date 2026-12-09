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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortalService = void 0;
const common_1 = require("@nestjs/common");
const crypto = __importStar(require("crypto"));
const razorpay_1 = __importDefault(require("razorpay"));
const prisma_service_1 = require("../prisma/prisma.service");
const billing_service_1 = require("../billing/billing.service");
const api_cache_service_1 = require("../common/api-cache.service");
const membership_renewal_helper_1 = require("../common/membership-renewal.helper");
let PortalService = class PortalService {
    prisma;
    billingService;
    apiCache;
    constructor(prisma, billingService, apiCache) {
        this.prisma = prisma;
        this.billingService = billingService;
        this.apiCache = apiCache;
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
            throw new common_1.BadRequestException('Online payment (Razorpay) is not configured yet. Please ask gym reception to add Razorpay keys in Settings.');
        }
        return {
            keyId,
            keySecret,
            instance: new razorpay_1.default({ key_id: keyId, key_secret: keySecret }),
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
    async lookupMember(rawQuery) {
        const query = String(rawQuery || '').trim();
        if (!query) {
            throw new common_1.BadRequestException('Please enter your Email ID or Mobile Number');
        }
        const digitsOnly = query.replace(/\D/g, '');
        const last10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : '';
        const orClauses = [
            { email: { equals: query, mode: 'insensitive' } },
            { mobile: query },
        ];
        if (last10) {
            orClauses.push({ mobile: { endsWith: last10 } }, { altMobile: { endsWith: last10 } });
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
        const maskedMobile = member.mobile && !member.mobile.startsWith('LEGACY-')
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
    async createRenewOrder(dto) {
        const [member, plan, rzp] = await Promise.all([
            this.prisma.member.findUnique({ where: { id: dto.memberId } }),
            this.prisma.membershipPlan.findUnique({ where: { id: dto.planId } }),
            this.getRazorpayConfig(),
        ]);
        if (!member)
            throw new common_1.NotFoundException('Member not found');
        if (!plan)
            throw new common_1.NotFoundException('Membership plan not found');
        const totals = (0, membership_renewal_helper_1.calculateInvoiceTotals)({
            amount: plan.price,
            gstRate: 5,
            discount: 0,
            lateFee: 0,
        });
        const order = await rzp.instance.orders.create({
            amount: Math.round(totals.totalAmount * 100),
            currency: 'INR',
            receipt: `QR_REN_${member.memberId}`.slice(0, 32),
            notes: {
                flow: 'PORTAL_RENEW',
                memberId: member.id,
                planId: plan.id,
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
                gstRate: totals.gstRate,
                gstAmount: totals.gstAmount,
                totalAmount: totals.totalAmount,
            },
        };
    }
    async createRegisterOrder(dto) {
        const cleanMobile = String(dto.mobile || '').trim();
        const cleanEmail = dto.email ? String(dto.email).trim() : undefined;
        const last10 = cleanMobile.replace(/\D/g, '').slice(-10);
        const [existingByMobile, existingByEmail, plan, rzp] = await Promise.all([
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
        ]);
        if (existingByMobile) {
            throw new common_1.ConflictException('This mobile number is already registered. Please use Lookup & Renew Plan instead.');
        }
        if (existingByEmail) {
            throw new common_1.ConflictException('This email is already registered. Please use Lookup & Renew Plan instead.');
        }
        if (!plan)
            throw new common_1.NotFoundException('Membership plan not found');
        const totals = (0, membership_renewal_helper_1.calculateInvoiceTotals)({
            amount: plan.price,
            gstRate: 5,
            discount: 0,
            lateFee: 0,
        });
        const order = await rzp.instance.orders.create({
            amount: Math.round(totals.totalAmount * 100),
            currency: 'INR',
            receipt: `QR_NEW_${Date.now()}`.slice(0, 32),
            notes: {
                flow: 'PORTAL_REGISTER',
                planId: plan.id,
                mobile: cleanMobile,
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
                gstRate: totals.gstRate,
                gstAmount: totals.gstAmount,
                totalAmount: totals.totalAmount,
            },
        };
    }
    async verifyAndCompletePayment(dto) {
        const { keySecret } = await this.getRazorpayConfig();
        const expected = crypto
            .createHmac('sha256', keySecret)
            .update(`${dto.razorpay_order_id}|${dto.razorpay_payment_id}`)
            .digest('hex');
        if (expected !== dto.razorpay_signature) {
            throw new common_1.BadRequestException('Invalid Razorpay payment signature');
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
        if (!plan)
            throw new common_1.NotFoundException('Membership plan not found');
        const totals = (0, membership_renewal_helper_1.calculateInvoiceTotals)({
            amount: plan.price,
            gstRate: 5,
            discount: 0,
            lateFee: 0,
        });
        const completed = await this.prisma.$transaction(async (tx) => {
            let member;
            let subscription;
            if (dto.flow === 'REGISTER') {
                const allMemberIds = await tx.member.findMany({
                    select: { memberId: true },
                });
                let maxNum = 0;
                for (const m of allMemberIds) {
                    const code = String(m.memberId || '').trim().toUpperCase();
                    if (!code.startsWith('AF'))
                        continue;
                    const match = code.match(/(\d+)$/);
                    if (match) {
                        const num = parseInt(match[1], 10);
                        if (!Number.isNaN(num) && num > maxNum)
                            maxNum = num;
                    }
                }
                const memberId = `AFE-${(maxNum + 1).toString().padStart(3, '0')}`;
                const now = new Date();
                const endDate = (0, membership_renewal_helper_1.addCalendarMonths)(now, plan.durationInMonths);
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
            }
            else {
                if (!dto.memberId) {
                    throw new common_1.BadRequestException('memberId is required for renewal');
                }
                const activation = await (0, membership_renewal_helper_1.activateOrRenewMembershipInTx)(tx, {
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
            const invoiceNumber = await (0, membership_renewal_helper_1.generateInvoiceNumber)(tx);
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
                    discount: 0,
                    discountType: 'AMOUNT',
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
                    notes: `Office QR Online Payment — ${plan.name}`,
                },
                include: {
                    member: true,
                    subscription: { include: { plan: true } },
                    plan: true,
                },
            });
            return { member, subscription, invoice };
        }, { maxWait: 10000, timeout: 25000 });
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
                .catch(() => { });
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
};
exports.PortalService = PortalService;
exports.PortalService = PortalService = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Optional)()),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        billing_service_1.BillingService,
        api_cache_service_1.ApiCacheService])
], PortalService);
//# sourceMappingURL=portal.service.js.map