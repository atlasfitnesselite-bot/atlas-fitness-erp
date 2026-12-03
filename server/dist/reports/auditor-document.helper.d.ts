export interface AuditorReportData {
    company: {
        name: string;
        gstin: string;
        address: string;
        email: string;
        phone: string;
    };
    period: {
        timeframe: string;
        purpose?: string;
        label: string;
        startDate: Date | string;
        endDate: Date | string;
    };
    summary: {
        membershipBase: number;
        membershipDiscount: number;
        membershipTaxable: number;
        cafeTaxable: number;
        totalTaxableRevenue: number;
        totalCgst: number;
        totalSgst: number;
        totalGstLiability: number;
        invLateFee: number;
        totalGrossInvoiced: number;
        totalCollected: number;
        totalReceivable: number;
        operatingExpenses: number;
        payrollExpense: number;
        totalOutflow: number;
        netAccrualProfit: number;
        netCashFlow: number;
    };
    gstBreakdown: {
        b2b: {
            count: number;
            taxable: number;
            cgst: number;
            sgst: number;
            total: number;
        };
        b2c: {
            count: number;
            taxable: number;
            cgst: number;
            sgst: number;
            total: number;
        };
    };
    paymentModes: Array<{
        mode: string;
        count: number;
        amount: number;
    }>;
    monthlySummary: Array<{
        monthKey: string;
        label: string;
        invoiceCount: number;
        cafeCount: number;
        membershipTaxable: number;
        cafeTaxable: number;
        totalTaxable: number;
        cgst: number;
        sgst: number;
        totalGst: number;
        grossTotal: number;
        collected: number;
        outflow: number;
        netProfit: number;
    }>;
    invoiceLedger: Array<{
        id: string;
        invoiceNumber: string;
        invoiceDate: Date | string;
        paidDate: Date | string | null;
        memberCode: string;
        memberName: string;
        memberPhone?: string;
        memberGstin: string;
        memberPan?: string;
        supplyType: string;
        planName: string;
        base: number;
        discount: number;
        taxable: number;
        gstRate: number;
        cgst: number;
        sgst: number;
        totalGst: number;
        lateFee: number;
        total: number;
        paid: number;
        due: number;
        status: string;
        paymentMethod: string;
        transactionRef: string;
    }>;
    cafeLedger: Array<{
        orderNumber: string;
        date: Date | string;
        customerName: string;
        taxable: number;
        cgst: number;
        sgst: number;
        total: number;
        paid: number;
        paymentStatus: string;
        paymentMethod: string;
    }>;
    expenseLedger: Array<{
        date: Date | string;
        category: string;
        description: string;
        amount: number;
    }>;
}
export interface SalesDocData {
    company: {
        name: string;
        gstin: string;
        address: string;
        phone: string;
        email: string;
    };
    rangeInfo: {
        label: string;
        startDate: string;
        endDate: string;
        monthCount: number;
    };
    totalRevenue: number;
    invoiceRevenue: number;
    merchandiseSales: number;
    newMemberships: number;
    avgRevenuePerUser: number;
    operatingExpenses: number;
    payrollExpense: number;
    netIncome: number;
    monthlyBreakdown: Array<{
        label: string;
        membershipRevenue: number;
        ptRevenue: number;
        otherRevenue: number;
        cafeSales: number;
        totalRevenue: number;
        collectionCount: number;
    }>;
    categories: Array<{
        name: string;
        rawValue?: number;
        val: string;
        pct: string;
    }>;
    ledgerRows?: Array<{
        date: string;
        number: string;
        memberCode: string;
        memberName: string;
        category: string;
        paymentMethod: string;
        amount: number;
    }>;
}
export declare function buildAuditorDocxBuffer(r: AuditorReportData): Promise<Buffer>;
export declare function buildSalesDocxBuffer(r: SalesDocData): Promise<Buffer>;
export declare function buildAuditorPdfBuffer(r: AuditorReportData): Promise<Buffer>;
