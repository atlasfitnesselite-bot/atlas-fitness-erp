import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
export type PrismaClientLike = PrismaService | Prisma.TransactionClient;
export type RenewalMode = 'EXTEND_EXPIRY' | 'IMMEDIATE_CHANGE' | 'CUSTOM_DATE';
export declare function addCalendarMonths(baseDate: Date, months?: number): Date;
export declare function subtractCalendarMonths(baseDate: Date, months?: number): Date;
export declare function parseCalendarDate(input?: string | Date | null, utcHour?: number): Date | undefined;
export declare function resolveInvoiceDates(invoice: any): {
    invoiceDate: Date;
    dueDate: Date;
    validUpto: Date;
    periodStart: Date;
    periodEnd: Date;
    planDuration: any;
    hasPlanPeriod: boolean;
};
export declare function normalizeGstRateValue(rate: number): number;
export declare function resolveEffectiveGstRate(params: {
    gstRate?: number | null;
    gstAmount?: number | null;
    taxableAmount?: number | null;
    fallbackRate?: number;
}): number;
export declare function calculateInvoiceTotals(params: {
    amount: number;
    gstRate?: number;
    discount?: number;
    discountType?: string;
    lateFee?: number;
}): {
    gstRate: number;
    gstAmount: number;
    cgst: number;
    sgst: number;
    totalAmount: number;
    discountVal: number;
    taxableAmount: number;
};
export declare function generateInvoiceNumber(tx: PrismaClientLike): Promise<string>;
export declare function computeRemainingProration(sub: {
    startDate: Date;
    endDate: Date;
    plan?: {
        price: number;
        name?: string | null;
    } | null;
} | null, now?: Date): {
    remainingDays: number;
    totalDays: number;
    remainingValue: number;
};
export declare function activateOrRenewMembershipInTx(tx: PrismaClientLike, params: {
    memberId: string;
    planId: string;
    mode?: RenewalMode;
    startDate?: string | Date;
    customDurationMonths?: number;
    performedByUserId?: string | null;
    actionLabel?: string;
    extraNotes?: string | null;
}): Promise<{
    subscription: {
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
    };
    previousSubscription: {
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
    };
    memberStatusUpdated: boolean;
    isPlanChange: boolean;
}>;
export declare function syncExpiredSubscriptionsInDb(tx: PrismaClientLike, now?: Date): Promise<{
    expiredSubscriptionsCount: number;
    expiredMembersCount: number;
    reactivatedMembersCount: number;
}>;
