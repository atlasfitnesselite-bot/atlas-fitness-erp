import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
export type PrismaClientLike = PrismaService | Prisma.TransactionClient;
export type RenewalMode = 'EXTEND_EXPIRY' | 'IMMEDIATE_CHANGE' | 'CUSTOM_DATE';
export declare function addCalendarMonths(baseDate: Date, months?: number): Date;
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
    };
    previousSubscription: {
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
    };
    memberStatusUpdated: boolean;
    isPlanChange: boolean;
}>;
export declare function syncExpiredSubscriptionsInDb(tx: PrismaClientLike, now?: Date): Promise<{
    expiredSubscriptionsCount: number;
    expiredMembersCount: number;
}>;
