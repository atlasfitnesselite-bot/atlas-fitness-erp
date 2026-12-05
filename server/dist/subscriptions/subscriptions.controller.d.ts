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
    }>;
    syncExpiredSubscriptions(): Promise<{
        expiredSubscriptionsCount: number;
        expiredMembersCount: number;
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
