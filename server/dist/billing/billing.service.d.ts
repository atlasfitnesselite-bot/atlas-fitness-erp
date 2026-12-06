import { PrismaService } from '../prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { PayInvoiceDto } from './dto/pay-invoice.dto';
import { PdfService } from './pdf.service';
import { EmailService } from './email.service';
export declare class BillingService {
    private readonly prisma;
    private readonly pdfService;
    private readonly emailService;
    constructor(prisma: PrismaService, pdfService: PdfService, emailService: EmailService);
    createInvoice(data: CreateInvoiceDto): Promise<{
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
                plan: {
                    id: string;
                    name: string;
                    price: number;
                    durationInMonths: number;
                };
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
        dueDate: Date;
        paidDate: Date | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    }>;
    updateInvoice(id: string, data: Partial<CreateInvoiceDto>): Promise<{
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
        dueDate: Date;
        paidDate: Date | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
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
        dueDate: Date;
        paidDate: Date | null;
        transactionReference: string | null;
        razorpayOrderId: string | null;
        razorpayPaymentId: string | null;
    }>;
    deleteInvoice(id: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getBillingSummary(): Promise<{
        totalRevenue: number;
        todayCollections: number;
        pendingAmount: number;
        overdueCount: number;
    }>;
    generatePdfBuffer(id: string): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    getRazorpayStatus(): Promise<{
        configured: boolean;
        mode: string;
    }>;
    private getRazorpayConfig;
    createRazorpayOrder(invoiceId: string): Promise<{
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
            dueDate: Date;
            paidDate: Date | null;
            transactionReference: string | null;
            razorpayOrderId: string | null;
            razorpayPaymentId: string | null;
        };
    }>;
    sendInvoiceEmail(id: string): Promise<{
        success: boolean;
        message: string;
    }>;
    verifyRevenuePin(userId: string, pin: string): Promise<{
        valid: boolean;
    }>;
    changeRevenuePin(userId: string, currentPin: string, newPin: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
