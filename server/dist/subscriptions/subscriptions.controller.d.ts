import { SubscriptionsService } from './subscriptions.service';
import { CreateMembershipPlanDto } from './dto/create-membership-plan.dto';
import { AssignPlanDto } from './dto/assign-plan.dto';
import { RenewSubscriptionDto } from './dto/renew-subscription.dto';
export declare class SubscriptionsController {
    private readonly subscriptionsService;
    constructor(subscriptionsService: SubscriptionsService);
    createPlan(createMembershipPlanDto: CreateMembershipPlanDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        isActive: boolean;
        price: number;
        gstRate: number;
        durationInMonths: number;
    }>;
    getPlans(): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        isActive: boolean;
        price: number;
        gstRate: number;
        durationInMonths: number;
    }[]>;
    getPlanById(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        isActive: boolean;
        price: number;
        gstRate: number;
        durationInMonths: number;
    }>;
    updatePlan(id: string, updateDto: Partial<CreateMembershipPlanDto>): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        isActive: boolean;
        price: number;
        gstRate: number;
        durationInMonths: number;
    }>;
    deletePlan(id: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        description: string | null;
        isActive: boolean;
        price: number;
        gstRate: number;
        durationInMonths: number;
    }>;
    assignPlan(assignPlanDto: AssignPlanDto, req: any): Promise<{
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
    }>;
    renewSubscription(renewDto: RenewSubscriptionDto, req: any): Promise<{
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
            firstName: string;
            lastName: string;
            mobile: string;
            status: string;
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
    })[]>;
}
