import type { Response } from 'express';
import { BillingService } from './billing.service';
import { OldDbSyncService } from './old-db-sync.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { PayInvoiceDto } from './dto/pay-invoice.dto';
export declare class BillingController {
    private readonly billingService;
    private readonly oldDbSyncService;
    constructor(billingService: BillingService, oldDbSyncService: OldDbSyncService);
    syncOldDb(): Promise<{
        skipped: boolean;
        message: string;
        success?: undefined;
        summary?: undefined;
        error?: undefined;
    } | {
        success: boolean;
        summary: {
            newMembers: number;
            newSubscriptions: number;
            newInvoices: number;
            updatedInvoices: number;
            newCafeProducts: number;
            newCafeOrders: number;
        };
        skipped?: undefined;
        message?: undefined;
        error?: undefined;
    } | {
        success: boolean;
        error: any;
        skipped?: undefined;
        message?: undefined;
        summary?: undefined;
    }>;
    getSummary(): Promise<{
        totalRevenue: number;
        todayCollections: number;
        pendingAmount: number;
        overdueCount: number;
    }>;
    createInvoice(createInvoiceDto: CreateInvoiceDto): Promise<{
        member: {
            id: string;
            gstNumber: string | null;
            email: string | null;
            createdAt: Date;
            updatedAt: Date;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            gender: string | null;
            dateOfBirth: Date | null;
            bloodGroup: string | null;
            maritalStatus: string | null;
            nationality: string | null;
            mobile: string;
            joiningDate: Date;
            status: string;
            branch: string | null;
            aadhaarNumber: string | null;
            panNumber: string | null;
            memberId: string;
            accessCardId: string | null;
            occupation: string | null;
            altMobile: string | null;
            passportNumber: string | null;
            height: string | null;
            weight: string | null;
            workoutType: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            isActive: boolean;
            price: number;
            gstRate: number;
            durationInMonths: number;
        } | null;
        subscription: ({
            plan: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                description: string | null;
                isActive: boolean;
                price: number;
                gstRate: number;
                durationInMonths: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            startDate: Date;
            endDate: Date;
            memberId: string;
            planId: string;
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
        status: string;
        notes: string | null;
        memberId: string;
        amount: number;
        dueDate: Date;
        planId: string | null;
        gstRate: number;
        invoiceNumber: string | null;
        subscriptionId: string | null;
        memberGstNumber: string | null;
        memberPanNumber: string | null;
        gstAmount: number;
        cgst: number;
        sgst: number;
        lateFee: number;
        discount: number;
        discountType: string | null;
        totalAmount: number;
        paidAmount: number;
        paidDate: Date | null;
        paymentMethod: string | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    }>;
    getInvoices(): Promise<({
        member: {
            id: string;
            gstNumber: string | null;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            panNumber: string | null;
            memberId: string;
            altMobile: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            isActive: boolean;
            price: number;
            gstRate: number;
            durationInMonths: number;
        } | null;
        subscription: ({
            plan: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                description: string | null;
                isActive: boolean;
                price: number;
                gstRate: number;
                durationInMonths: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            startDate: Date;
            endDate: Date;
            memberId: string;
            planId: string;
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
        status: string;
        notes: string | null;
        memberId: string;
        amount: number;
        dueDate: Date;
        planId: string | null;
        gstRate: number;
        invoiceNumber: string | null;
        subscriptionId: string | null;
        memberGstNumber: string | null;
        memberPanNumber: string | null;
        gstAmount: number;
        cgst: number;
        sgst: number;
        lateFee: number;
        discount: number;
        discountType: string | null;
        totalAmount: number;
        paidAmount: number;
        paidDate: Date | null;
        paymentMethod: string | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    })[]>;
    getInvoiceById(id: string): Promise<{
        member: {
            id: string;
            gstNumber: string | null;
            email: string | null;
            createdAt: Date;
            updatedAt: Date;
            firstName: string;
            lastName: string;
            profilePicture: string | null;
            gender: string | null;
            dateOfBirth: Date | null;
            bloodGroup: string | null;
            maritalStatus: string | null;
            nationality: string | null;
            mobile: string;
            joiningDate: Date;
            status: string;
            branch: string | null;
            aadhaarNumber: string | null;
            panNumber: string | null;
            memberId: string;
            accessCardId: string | null;
            occupation: string | null;
            altMobile: string | null;
            passportNumber: string | null;
            height: string | null;
            weight: string | null;
            workoutType: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            isActive: boolean;
            price: number;
            gstRate: number;
            durationInMonths: number;
        } | null;
        subscription: ({
            plan: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                description: string | null;
                isActive: boolean;
                price: number;
                gstRate: number;
                durationInMonths: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            startDate: Date;
            endDate: Date;
            memberId: string;
            planId: string;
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
        status: string;
        notes: string | null;
        memberId: string;
        amount: number;
        dueDate: Date;
        planId: string | null;
        gstRate: number;
        invoiceNumber: string | null;
        subscriptionId: string | null;
        memberGstNumber: string | null;
        memberPanNumber: string | null;
        gstAmount: number;
        cgst: number;
        sgst: number;
        lateFee: number;
        discount: number;
        discountType: string | null;
        totalAmount: number;
        paidAmount: number;
        paidDate: Date | null;
        paymentMethod: string | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    }>;
    updateInvoice(id: string, updateDto: Partial<CreateInvoiceDto>): Promise<{
        member: {
            id: string;
            gstNumber: string | null;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            panNumber: string | null;
            memberId: string;
            altMobile: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            isActive: boolean;
            price: number;
            gstRate: number;
            durationInMonths: number;
        } | null;
        subscription: ({
            plan: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                description: string | null;
                isActive: boolean;
                price: number;
                gstRate: number;
                durationInMonths: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            startDate: Date;
            endDate: Date;
            memberId: string;
            planId: string;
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
        status: string;
        notes: string | null;
        memberId: string;
        amount: number;
        dueDate: Date;
        planId: string | null;
        gstRate: number;
        invoiceNumber: string | null;
        subscriptionId: string | null;
        memberGstNumber: string | null;
        memberPanNumber: string | null;
        gstAmount: number;
        cgst: number;
        sgst: number;
        lateFee: number;
        discount: number;
        discountType: string | null;
        totalAmount: number;
        paidAmount: number;
        paidDate: Date | null;
        paymentMethod: string | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    }>;
    downloadInvoicePdf(id: string, res: Response): Promise<void>;
    sendInvoiceEmail(id: string): Promise<{
        success: boolean;
        message: string;
    }>;
    payInvoice(id: string, payInvoiceDto: PayInvoiceDto): Promise<{
        member: {
            id: string;
            gstNumber: string | null;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            panNumber: string | null;
            memberId: string;
            altMobile: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            isActive: boolean;
            price: number;
            gstRate: number;
            durationInMonths: number;
        } | null;
        subscription: ({
            plan: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                description: string | null;
                isActive: boolean;
                price: number;
                gstRate: number;
                durationInMonths: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            startDate: Date;
            endDate: Date;
            memberId: string;
            planId: string;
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
        status: string;
        notes: string | null;
        memberId: string;
        amount: number;
        dueDate: Date;
        planId: string | null;
        gstRate: number;
        invoiceNumber: string | null;
        subscriptionId: string | null;
        memberGstNumber: string | null;
        memberPanNumber: string | null;
        gstAmount: number;
        cgst: number;
        sgst: number;
        lateFee: number;
        discount: number;
        discountType: string | null;
        totalAmount: number;
        paidAmount: number;
        paidDate: Date | null;
        paymentMethod: string | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    }>;
    collectPayment(body: {
        invoiceId: string;
        amount?: number;
        method?: string;
        paymentMethod?: string;
        transactionReference?: string;
    }): Promise<{
        member: {
            id: string;
            gstNumber: string | null;
            email: string | null;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            panNumber: string | null;
            memberId: string;
            altMobile: string | null;
        };
        plan: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            description: string | null;
            isActive: boolean;
            price: number;
            gstRate: number;
            durationInMonths: number;
        } | null;
        subscription: ({
            plan: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                description: string | null;
                isActive: boolean;
                price: number;
                gstRate: number;
                durationInMonths: number;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            status: string;
            startDate: Date;
            endDate: Date;
            memberId: string;
            planId: string;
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
        status: string;
        notes: string | null;
        memberId: string;
        amount: number;
        dueDate: Date;
        planId: string | null;
        gstRate: number;
        invoiceNumber: string | null;
        subscriptionId: string | null;
        memberGstNumber: string | null;
        memberPanNumber: string | null;
        gstAmount: number;
        cgst: number;
        sgst: number;
        lateFee: number;
        discount: number;
        discountType: string | null;
        totalAmount: number;
        paidAmount: number;
        paidDate: Date | null;
        paymentMethod: string | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    }>;
    createRazorpayOrder(body: {
        invoiceId: string;
    }): Promise<{
        success: boolean;
        order: import("razorpay/dist/types/orders").Orders.RazorpayOrder;
        key: string;
    }>;
    verifyRazorpayPayment(body: {
        invoiceId: string;
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
    }): Promise<{
        success: boolean;
        message: string;
        invoice: {
            member: {
                id: string;
                gstNumber: string | null;
                email: string | null;
                firstName: string;
                lastName: string;
                mobile: string;
                status: string;
                panNumber: string | null;
                memberId: string;
                altMobile: string | null;
            };
            plan: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                name: string;
                description: string | null;
                isActive: boolean;
                price: number;
                gstRate: number;
                durationInMonths: number;
            } | null;
            subscription: ({
                plan: {
                    id: string;
                    createdAt: Date;
                    updatedAt: Date;
                    name: string;
                    description: string | null;
                    isActive: boolean;
                    price: number;
                    gstRate: number;
                    durationInMonths: number;
                };
            } & {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                status: string;
                startDate: Date;
                endDate: Date;
                memberId: string;
                planId: string;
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
            status: string;
            notes: string | null;
            memberId: string;
            amount: number;
            dueDate: Date;
            planId: string | null;
            gstRate: number;
            invoiceNumber: string | null;
            subscriptionId: string | null;
            memberGstNumber: string | null;
            memberPanNumber: string | null;
            gstAmount: number;
            cgst: number;
            sgst: number;
            lateFee: number;
            discount: number;
            discountType: string | null;
            totalAmount: number;
            paidAmount: number;
            paidDate: Date | null;
            paymentMethod: string | null;
            transactionReference: string | null;
            razorpayOrderId: string | null;
            razorpayPaymentId: string | null;
        };
    }>;
    deleteInvoice(id: string): Promise<{
        success: boolean;
        message: string;
    }>;
    verifyPin(req: {
        user: {
            id: string;
        };
    }, pin: string): Promise<{
        valid: boolean;
    }>;
    changePin(req: {
        user: {
            id: string;
        };
    }, currentPin: string, newPin: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
