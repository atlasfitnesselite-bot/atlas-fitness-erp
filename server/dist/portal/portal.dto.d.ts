export declare class PortalLookupDto {
    query: string;
}
export declare class PortalValidatePromoDto {
    code: string;
    planId?: string;
}
export declare class CreatePromoCodeDto {
    code: string;
    discountPercent: number;
    description?: string;
    maxUses?: number;
    expiresAt?: string;
}
export declare class UpdatePromoCodeDto {
    discountPercent?: number;
    description?: string;
    isActive?: boolean;
    maxUses?: number;
    expiresAt?: string;
}
export declare class PortalRenewOrderDto {
    memberId: string;
    planId: string;
    promoCode?: string;
}
export declare class PortalRegisterOrderDto {
    firstName: string;
    lastName?: string;
    mobile: string;
    email?: string;
    gender?: string;
    planId: string;
    promoCode?: string;
}
export declare class PortalVerifyPaymentDto {
    flow: 'RENEW' | 'REGISTER';
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
    planId: string;
    memberId?: string;
    firstName?: string;
    lastName?: string;
    mobile?: string;
    email?: string;
    gender?: string;
    promoCode?: string;
}
