import { PrismaService } from '../prisma/prisma.service';
import { AuditorReportData } from './auditor-document.helper';
export declare class ReportsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private round2;
    private formatInrVal;
    private getInvoiceCollectedAmount;
    private isPtInvoice;
    private formatYyyyMmDd;
    private parseSalesDateInput;
    private resolveSalesRange;
    private computeSalesReportData;
    getSalesOverview(params?: {
        range?: string;
        startDate?: string;
        endDate?: string;
    }): Promise<{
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
    exportSalesCsv(params?: {
        range?: string;
        startDate?: string;
        endDate?: string;
    }): Promise<{
        csv: string;
        filename: string;
    }>;
    exportSalesDocx(params?: {
        range?: string;
        startDate?: string;
        endDate?: string;
    }): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportSalesPdf(params?: {
        range?: string;
        startDate?: string;
        endDate?: string;
    }): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    generateComprehensiveReport(timeframe: 'daily' | 'weekly' | 'monthly' | 'yearly', dateString: string): Promise<{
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
    private resolveDateRange;
    getAuditorExportFilename(params: {
        timeframe?: string;
        date?: string;
        startDate?: string;
        endDate?: string;
        month?: string;
        fy?: string;
        year?: string;
        purpose?: string;
    }, ext: 'docx' | 'pdf' | 'csv'): string;
    getAuditorReport(params: {
        timeframe?: string;
        date?: string;
        startDate?: string;
        endDate?: string;
        month?: string;
        fy?: string;
        year?: string;
        purpose?: string;
    }): Promise<AuditorReportData>;
    exportAuditorDocx(params: {
        timeframe?: string;
        date?: string;
        startDate?: string;
        endDate?: string;
        month?: string;
        fy?: string;
        year?: string;
        purpose?: string;
    }): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportAuditorCsv(params: {
        timeframe?: string;
        date?: string;
        startDate?: string;
        endDate?: string;
        month?: string;
        fy?: string;
        year?: string;
        purpose?: string;
    }): Promise<string>;
    exportAuditorPdf(params: {
        timeframe?: string;
        date?: string;
        startDate?: string;
        endDate?: string;
        month?: string;
        fy?: string;
        year?: string;
        purpose?: string;
    }): Promise<Buffer>;
}
