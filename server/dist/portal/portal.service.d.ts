import { PrismaService } from '../prisma/prisma.service';
import { BillingService } from '../billing/billing.service';
import { ApiCacheService } from '../common/api-cache.service';
import { CreatePromoCodeDto, PortalRegisterOrderDto, PortalRenewOrderDto, PortalVerifyPaymentDto, UpdatePromoCodeDto } from './portal.dto';
export declare class PortalService {
    private readonly prisma;
    private readonly billingService;
    private readonly apiCache?;
    constructor(prisma: PrismaService, billingService: BillingService, apiCache?: ApiCacheService | undefined);
    private getRazorpayConfig;
    getPublicBootstrap(): Promise<{
        plans: {
            id: string;
            name: string;
            description: string | null;
            price: number;
            durationInMonths: number;
        }[];
        razorpay: {
            configured: boolean;
            mode: string;
        };
        gym: {
            name: string;
            contact: string;
            address: string;
        };
    }>;
    lookupMember(rawQuery: string): Promise<{
        plans: {
            id: string;
            name: string;
            description: string | null;
            price: number;
            durationInMonths: number;
        }[];
        razorpay: {
            configured: boolean;
            mode: string;
        };
        gym: {
            name: string;
            contact: string;
            address: string;
        };
        found: boolean;
        member: null;
        activeSubscription: null;
    } | {
        plans: {
            id: string;
            name: string;
            description: string | null;
            price: number;
            durationInMonths: number;
        }[];
        razorpay: {
            configured: boolean;
            mode: string;
        };
        gym: {
            name: string;
            contact: string;
            address: string;
        };
        found: boolean;
        member: {
            id: string;
            memberId: string;
            firstName: string;
            lastName: string;
            email: string | null;
            mobile: string | null;
            status: string;
        };
        activeSubscription: {
            id: string;
            status: string;
            startDate: Date;
            endDate: Date;
            plan: {
                id: string;
                name: string;
                price: number;
                durationInMonths: number;
            };
        };
    }>;
    listPromoCodes(): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        code: string;
        expiresAt: Date | null;
        discountPercent: number;
        maxUses: number | null;
        usageCount: number;
    }[]>;
    createPromoCode(dto: CreatePromoCodeDto): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        code: string;
        expiresAt: Date | null;
        discountPercent: number;
        maxUses: number | null;
        usageCount: number;
    }>;
    updatePromoCode(id: string, dto: UpdatePromoCodeDto): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        code: string;
        expiresAt: Date | null;
        discountPercent: number;
        maxUses: number | null;
        usageCount: number;
    }>;
    deletePromoCode(id: string): Promise<{
        success: boolean;
    }>;
    resolveValidPromo(rawCode?: string | null): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        code: string;
        expiresAt: Date | null;
        discountPercent: number;
        maxUses: number | null;
        usageCount: number;
    } | null>;
    validatePromoForPlan(code: string, planId?: string): Promise<{
        valid: boolean;
        code: string;
        discountPercent: number;
        description: string | null;
        pricing: any;
    }>;
    createRenewOrder(dto: PortalRenewOrderDto): Promise<{
        success: boolean;
        key: string;
        order: import("razorpay/dist/types/orders").Orders.RazorpayOrder;
        summary: {
            planName: string;
            durationInMonths: number;
            baseAmount: number;
            promoCode: string | null;
            discountPercent: number;
            discountAmount: number;
            gstRate: number;
            gstAmount: number;
            totalAmount: number;
        };
    }>;
    createRegisterOrder(dto: PortalRegisterOrderDto): Promise<{
        success: boolean;
        key: string;
        order: import("razorpay/dist/types/orders").Orders.RazorpayOrder;
        summary: {
            planName: string;
            durationInMonths: number;
            baseAmount: number;
            promoCode: string | null;
            discountPercent: number;
            discountAmount: number;
            gstRate: number;
            gstAmount: number;
            totalAmount: number;
        };
    }>;
    verifyAndCompletePayment(dto: PortalVerifyPaymentDto): Promise<{
        success: boolean;
        alreadyProcessed: boolean;
        member: {
            id: string;
            email: string | null;
            createdAt: Date;
            updatedAt: Date;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
            branch: string | null;
            status: string;
            profilePicture: string | null;
            accessCardId: string | null;
            gender: string | null;
            dateOfBirth: Date | null;
            bloodGroup: string | null;
            nationality: string | null;
            occupation: string | null;
            altMobile: string | null;
            joiningDate: Date;
            aadhaarNumber: string | null;
            maritalStatus: string | null;
            passportNumber: string | null;
            height: string | null;
            weight: string | null;
            workoutType: string | null;
            gstNumber: string | null;
            panNumber: string | null;
        };
        subscription: ({
            plan: {
                id: string;
                name: string;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                price: number;
                durationInMonths: number;
                gstRate: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            memberId: string;
            planId: string;
            status: string;
            startDate: Date;
            endDate: Date;
            isFrozen: boolean;
            frozenDate: Date | null;
            frozenUntil: Date | null;
            agreementUrl: string | null;
        }) | null;
        invoice: {
            member: {
                id: string;
                email: string | null;
                createdAt: Date;
                updatedAt: Date;
                memberId: string;
                firstName: string;
                lastName: string;
                mobile: string;
                branch: string | null;
                status: string;
                profilePicture: string | null;
                accessCardId: string | null;
                gender: string | null;
                dateOfBirth: Date | null;
                bloodGroup: string | null;
                nationality: string | null;
                occupation: string | null;
                altMobile: string | null;
                joiningDate: Date;
                aadhaarNumber: string | null;
                maritalStatus: string | null;
                passportNumber: string | null;
                height: string | null;
                weight: string | null;
                workoutType: string | null;
                gstNumber: string | null;
                panNumber: string | null;
            };
            plan: {
                id: string;
                name: string;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                price: number;
                durationInMonths: number;
                gstRate: number;
            } | null;
            subscription: ({
                plan: {
                    id: string;
                    name: string;
                    isActive: boolean;
                    createdAt: Date;
                    updatedAt: Date;
                    description: string | null;
                    price: number;
                    durationInMonths: number;
                    gstRate: number;
                };
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                memberId: string;
                planId: string;
                status: string;
                startDate: Date;
                endDate: Date;
                isFrozen: boolean;
                frozenDate: Date | null;
                frozenUntil: Date | null;
                agreementUrl: string | null;
            }) | null;
        } & {
            memberAddress: string | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            memberId: string;
            planId: string | null;
            totalAmount: number;
            amount: number;
            paidAmount: number;
            paymentMethod: string | null;
            status: string;
            notes: string | null;
            gstRate: number;
            gstAmount: number;
            cgst: number;
            sgst: number;
            lateFee: number;
            discount: number;
            invoiceNumber: string | null;
            subscriptionId: string | null;
            memberGstNumber: string | null;
            memberPanNumber: string | null;
            discountType: string | null;
            planStartDate: Date | null;
            dueDate: Date;
            paidDate: Date | null;
            transactionReference: string | null;
            razorpayOrderId: string | null;
            razorpayPaymentId: string | null;
        };
    } | {
        success: boolean;
        member: {
            id: any;
            memberId: any;
            firstName: any;
            lastName: any;
            email: any;
            status: any;
        };
        subscription: any;
        invoice: {
            member: {
                id: string;
                email: string | null;
                createdAt: Date;
                updatedAt: Date;
                memberId: string;
                firstName: string;
                lastName: string;
                mobile: string;
                branch: string | null;
                status: string;
                profilePicture: string | null;
                accessCardId: string | null;
                gender: string | null;
                dateOfBirth: Date | null;
                bloodGroup: string | null;
                nationality: string | null;
                occupation: string | null;
                altMobile: string | null;
                joiningDate: Date;
                aadhaarNumber: string | null;
                maritalStatus: string | null;
                passportNumber: string | null;
                height: string | null;
                weight: string | null;
                workoutType: string | null;
                gstNumber: string | null;
                panNumber: string | null;
            };
            plan: {
                id: string;
                name: string;
                isActive: boolean;
                createdAt: Date;
                updatedAt: Date;
                description: string | null;
                price: number;
                durationInMonths: number;
                gstRate: number;
            } | null;
            subscription: ({
                plan: {
                    id: string;
                    name: string;
                    isActive: boolean;
                    createdAt: Date;
                    updatedAt: Date;
                    description: string | null;
                    price: number;
                    durationInMonths: number;
                    gstRate: number;
                };
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                memberId: string;
                planId: string;
                status: string;
                startDate: Date;
                endDate: Date;
                isFrozen: boolean;
                frozenDate: Date | null;
                frozenUntil: Date | null;
                agreementUrl: string | null;
            }) | null;
        } & {
            memberAddress: string | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            memberId: string;
            planId: string | null;
            totalAmount: number;
            amount: number;
            paidAmount: number;
            paymentMethod: string | null;
            status: string;
            notes: string | null;
            gstRate: number;
            gstAmount: number;
            cgst: number;
            sgst: number;
            lateFee: number;
            discount: number;
            invoiceNumber: string | null;
            subscriptionId: string | null;
            memberGstNumber: string | null;
            memberPanNumber: string | null;
            discountType: string | null;
            planStartDate: Date | null;
            dueDate: Date;
            paidDate: Date | null;
            transactionReference: string | null;
            razorpayOrderId: string | null;
            razorpayPaymentId: string | null;
        };
        alreadyProcessed?: undefined;
    }>;
}
