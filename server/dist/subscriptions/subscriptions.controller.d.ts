import { SubscriptionsService } from './subscriptions.service';
import { CreateMembershipPlanDto } from './dto/create-membership-plan.dto';
import { AssignPlanDto } from './dto/assign-plan.dto';
import { RenewSubscriptionDto } from './dto/renew-subscription.dto';
export declare class SubscriptionsController {
    private readonly subscriptionsService;
    constructor(subscriptionsService: SubscriptionsService);
    createPlan(createMembershipPlanDto: CreateMembershipPlanDto): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        durationInMonths: number;
        gstRate: number;
    }>;
    getPlans(): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        durationInMonths: number;
        gstRate: number;
    }[]>;
    getPlanById(id: string): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        durationInMonths: number;
        gstRate: number;
    }>;
    updatePlan(id: string, updateDto: Partial<CreateMembershipPlanDto>): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        durationInMonths: number;
        gstRate: number;
    }>;
    deletePlan(id: string): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        price: number;
        durationInMonths: number;
        gstRate: number;
    }>;
    assignPlan(assignPlanDto: AssignPlanDto, req: any): Promise<{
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
    }>;
    renewSubscription(renewDto: RenewSubscriptionDto, req: any): Promise<{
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
        isPlanChange: boolean;
        memberStatusUpdated: boolean;
        invoice: any;
    } | {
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
        previousSubscription: null;
        isPlanChange: boolean;
        memberStatusUpdated: boolean;
        invoice: ({
            member: {
                id: string;
                email: string | null;
                memberId: string;
                firstName: string;
                lastName: string;
                mobile: string;
                status: string;
                altMobile: string | null;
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
        }) | null;
        _duplicatePrevented: boolean;
    }>;
    syncExpiredSubscriptions(): Promise<{
        expiredSubscriptionsCount: number;
        expiredMembersCount: number;
        reactivatedMembersCount: number;
    }>;
    getSubscriptions(): Promise<({
        member: {
            id: string;
            email: string | null;
            memberId: string;
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
            altMobile: string | null;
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
    })[]>;
}
