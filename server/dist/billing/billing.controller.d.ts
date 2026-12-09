import type { Response } from 'express';
import { BillingService } from './billing.service';
import { OldDbSyncService } from './old-db-sync.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { PayInvoiceDto } from './dto/pay-invoice.dto';
import { SendInvoiceEmailDto } from './dto/send-invoice-email.dto';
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
        _duplicatePrevented: boolean;
        _emailStatus: {
            sent: boolean;
            email: string;
            reason?: undefined;
        } | {
            sent: boolean;
            reason: string;
            email?: undefined;
        };
        member: {
            subscriptions: {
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
            }[];
        } & {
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
    } | {
        _emailStatus: {
            sent: boolean;
            email?: string;
            reason?: string;
            error?: string;
            queued?: boolean;
        };
        member: {
            subscriptions: {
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
            }[];
        } & {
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
    }>;
    getInvoices(): Promise<({
        member: {
            subscriptions: {
                id: string;
                planId: string;
                status: string;
                startDate: Date;
                endDate: Date;
            }[];
            id: string;
            email: string | null;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            altMobile: string | null;
            gstNumber: string | null;
            panNumber: string | null;
        };
        plan: {
            id: string;
            name: string;
            price: number;
            durationInMonths: number;
        } | null;
        subscription: {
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
        } | null;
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
    })[]>;
    getInvoiceById(id: string): Promise<{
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
            price: number;
            durationInMonths: number;
        } | null;
        subscription: {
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
        } | null;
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
    }>;
    updateInvoice(id: string, updateDto: UpdateInvoiceDto): Promise<{
        member: {
            id: string;
            email: string | null;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            altMobile: string | null;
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
    }>;
    downloadInvoicePdf(id: string, res: Response): Promise<void>;
    sendInvoiceEmail(id: string, body?: SendInvoiceEmailDto): Promise<{
        email: string;
        savedToMember: boolean;
        success: boolean;
        message: string;
    }>;
    payInvoice(id: string, payInvoiceDto: PayInvoiceDto): Promise<{
        member: {
            id: string;
            email: string | null;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            altMobile: string | null;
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
            email: string | null;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            altMobile: string | null;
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
    }>;
    getRazorpayStatus(): Promise<{
        configured: boolean;
        mode: string;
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
                email: string | null;
                memberId: string;
                firstName: string;
                lastName: string;
                mobile: string;
                status: string;
                altMobile: string | null;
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
    resetPin(req: {
        user: {
            id: string;
        };
    }, accountPassword: string, newPin: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
