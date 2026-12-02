export declare class RenewSubscriptionDto {
    memberId: string;
    planId: string;
    mode?: 'EXTEND_EXPIRY' | 'IMMEDIATE_CHANGE' | 'CUSTOM_DATE';
    startDate?: string;
    customDurationMonths?: number;
    amount?: number;
    discount?: number;
    discountType?: 'AMOUNT' | 'PERCENTAGE';
    gstRate?: number;
    lateFee?: number;
    paidAmount?: number;
    paymentStatus?: 'PAID' | 'PENDING' | 'PARTIAL';
    paymentMethod?: string;
    transactionReference?: string;
    notes?: string;
    createInvoice?: boolean;
    sendEmail?: boolean;
    trainerId?: string;
    commissionPercentage?: number;
}
