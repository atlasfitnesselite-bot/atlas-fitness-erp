import { PrismaService } from '../prisma/prisma.service';
import { CreateMembershipPlanDto } from './dto/create-membership-plan.dto';
import { AssignPlanDto } from './dto/assign-plan.dto';
import { RenewSubscriptionDto } from './dto/renew-subscription.dto';
import { BillingService } from '../billing/billing.service';
export declare class SubscriptionsService {
    private readonly prisma;
    private readonly billingService;
    private readonly logger;
    constructor(prisma: PrismaService, billingService: BillingService);
    createPlan(data: CreateMembershipPlanDto): Promise<{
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
    updatePlan(id: string, data: Partial<CreateMembershipPlanDto>): Promise<{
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
    assignPlan(data: AssignPlanDto, userId?: string): Promise<{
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
    renewSubscription(dto: RenewSubscriptionDto, userId?: string): Promise<{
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
    handleHourlyExpirySync(): Promise<void>;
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
