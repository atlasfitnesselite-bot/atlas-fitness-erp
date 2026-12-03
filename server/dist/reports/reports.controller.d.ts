import type { Response } from 'express';
import { ReportsService } from './reports.service';
export declare class ReportsController {
    private readonly reportsService;
    constructor(reportsService: ReportsService);
    getSalesOverview(range?: string, startDate?: string, endDate?: string): Promise<{
        totalRevenue: number;
        invoiceRevenue: number;
        newMemberships: number;
        avgRevenuePerUser: number;
        ptSales: number;
        merchandiseSales: number;
        operatingExpenses: number;
        payrollExpense: number;
        expenses: number;
        netIncome: number;
        expenseBreakdown: {
            category: string;
            amount: number;
            pct: number;
        }[];
        trendMonths: string[];
        trendData: number[];
        monthlyBreakdown: {
            monthKey: string;
            label: string;
            membershipRevenue: number;
            ptRevenue: number;
            otherRevenue: number;
            cafeSales: number;
            totalRevenue: number;
            collectionCount: number;
        }[];
        categories: {
            name: string;
            rawValue: number;
            val: string;
            pct: string;
        }[];
        rangeInfo: {
            range: string;
            label: string;
            startDate: string;
            endDate: string;
            earliestDate: string | null;
            monthCount: number;
        };
        ledgerRows: {
            date: string;
            number: string;
            memberCode: string;
            memberName: string;
            category: string;
            paymentMethod: string;
            amount: number;
        }[] | undefined;
    }>;
    exportSalesCsv(res: Response, range?: string, startDate?: string, endDate?: string): Promise<void>;
    exportSalesDocx(res: Response, range?: string, startDate?: string, endDate?: string): Promise<void>;
    exportSalesPdf(res: Response, range?: string, startDate?: string, endDate?: string): Promise<void>;
    getComprehensiveReport(timeframe: 'daily' | 'weekly' | 'monthly' | 'yearly', date: string): Promise<{
        timeframe: "daily" | "weekly" | "monthly" | "yearly";
        startDate: Date;
        endDate: Date;
        metrics: {
            revenue: number;
            expenses: number;
            payroll: number;
            netIncome: number;
            attendance: {
                present: number;
                absent: number;
            };
            cafe: {
                revenue: number;
                orders: number;
            };
            pt: {
                revenue: number;
                completedSessions: number;
                cancelledSessions: number;
            };
            cleaning: {
                completed: number;
                total: number;
                completionRate: number;
            };
            maintenance: {
                resolved: number;
                total: number;
                resolutionRate: number;
            };
            members: {
                new: number;
                active: number;
            };
        };
    }>;
    getAuditorReport(timeframe?: string, date?: string, startDate?: string, endDate?: string, month?: string, fy?: string, year?: string, purpose?: string): Promise<import("./auditor-document.helper").AuditorReportData>;
    exportAuditorDocx(res: Response, timeframe?: string, date?: string, startDate?: string, endDate?: string, month?: string, fy?: string, year?: string, purpose?: string): Promise<void>;
    exportAuditorCsv(res: Response, timeframe?: string, date?: string, startDate?: string, endDate?: string, month?: string, fy?: string, year?: string, purpose?: string): Promise<void>;
    exportAuditorPdf(res: Response, timeframe?: string, date?: string, startDate?: string, endDate?: string, month?: string, fy?: string, year?: string, purpose?: string): Promise<void>;
    private getAuditorFilename;
}
