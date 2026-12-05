import { PrismaService } from '../prisma/prisma.service';
import { ApiCacheService } from '../common/api-cache.service';
export declare class AnalyticsService {
    private readonly prisma;
    private readonly apiCache?;
    private statsCache;
    private statsInFlight;
    constructor(prisma: PrismaService, apiCache?: ApiCacheService | undefined);
    getDashboardStats(): Promise<any>;
    private computeDashboardStats;
    getManagerDashboardStats(): Promise<{
        teamAttendanceToday: {
            present: number;
            absent: number;
            onLeave: number;
        };
        pendingLeaveRequests: number;
        pendingShiftRequests: number;
        totalActiveMembers: number;
        ptSessionsToday: number;
        newMembersThisWeek: number;
        maintenanceAlerts: number;
        recentActivity: {
            time: string;
            action: string;
            actionLabel: string;
            module: string;
            title: string;
            summary: string;
            description: string;
            actorName: string;
            actorEmail?: string | null;
            resource: string;
            details: string;
            createdAt: Date | string;
        }[];
    }>;
    getTrainerDashboardStats(userId: string): Promise<{
        todaysClients: {
            id: string;
            name: string;
            time: string;
            status: string;
        }[];
        upcomingSessions: {
            id: string;
            name: string;
            date: Date;
            time: string;
            status: string;
        }[];
        completedSessionsThisMonth: number;
        totalEarningsThisMonth: number;
        clientCount: number;
        attendanceStatus: {
            clockedIn: boolean;
            breakActive: boolean;
        };
        recentFeedback: never[];
    }>;
    getReceptionDashboardStats(): Promise<{
        memberCheckInsToday: number;
        newRegistrationsToday: number;
        upcomingRenewals: number;
        todayPayments: {
            count: number;
            total: number;
        };
        visitorsToday: number;
        todayClasses: {
            id: string;
            name: string;
            time: string;
            capacity: number;
            booked: number;
        }[];
    }>;
    getBusinessIntelligenceData(role: string): Promise<{
        isOwner: boolean;
        satisfaction: string;
        ptConversionRate: string;
        trainerPerformanceData: {
            name: string;
            sessions: number;
        }[];
        peakHoursData: {
            hour: string;
            count: any;
        }[];
        popularDaysData: {
            day: string;
            count: number;
        }[];
        clientRetentionData: {
            name: string;
            value: number;
        }[];
        membershipGrowthData: unknown[];
        financialData: {
            revenueData: {
                name: any;
                revenue: any;
            }[];
            cafeProfitData: {
                name: any;
                profit: any;
            }[];
        } | null;
    }>;
}
