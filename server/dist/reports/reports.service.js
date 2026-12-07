"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const pdfkit_1 = __importDefault(require("pdfkit"));
const atlas_branding_1 = require("../billing/atlas-branding");
const membership_renewal_helper_1 = require("../common/membership-renewal.helper");
const auditor_document_helper_1 = require("./auditor-document.helper");
let ReportsService = class ReportsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    round2(val) {
        return Math.round((Number(val) || 0) * 100) / 100;
    }
    formatInrVal(val) {
        return `₹${this.round2(val).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    }
    getInvoiceCollectedAmount(inv) {
        const status = String(inv.status || '').toUpperCase();
        const total = Number(inv.totalAmount || 0);
        const effectiveTotal = this.round2(total > 0 ? total : Number(inv.amount || 0));
        if (status === 'PAID') {
            return effectiveTotal;
        }
        const paid = Number(inv.paidAmount || 0);
        return paid > 0 ? this.round2(paid) : 0;
    }
    isPtInvoice(inv) {
        const planText = String(inv.plan?.name || inv.subscription?.plan?.name || '');
        if (/\bpt\b|personal\s+training/i.test(planText))
            return true;
        const notes = String(inv.notes || '');
        if (/^personal\s+training\s*:/i.test(notes))
            return true;
        if (planText)
            return false;
        return /personal\s+training|\bpt\b/i.test(notes);
    }
    formatYyyyMmDd(d) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    parseSalesDateInput(raw, endOfDay = false) {
        if (!raw)
            return null;
        const trimmed = String(raw).trim();
        const d = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
            ? new Date(`${trimmed}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`)
            : new Date(trimmed);
        if (Number.isNaN(d.getTime()))
            return null;
        if (endOfDay) {
            d.setHours(23, 59, 59, 999);
        }
        else {
            d.setHours(0, 0, 0, 0);
        }
        return d;
    }
    resolveSalesRange(params) {
        const now = new Date();
        const endOfToday = new Date(now);
        endOfToday.setHours(23, 59, 59, 999);
        const rawRange = String(params?.range || '').toUpperCase();
        const customStart = this.parseSalesDateInput(params?.startDate, false);
        const customEnd = this.parseSalesDateInput(params?.endDate, true);
        if ((rawRange === 'CUSTOM' || (customStart && customEnd)) &&
            customStart &&
            customEnd) {
            const [start, end] = customStart <= customEnd
                ? [customStart, customEnd]
                : [customEnd, customStart];
            return {
                range: 'CUSTOM',
                label: `${start.toLocaleDateString('en-IN')} to ${end.toLocaleDateString('en-IN')}`,
                filterStart: start,
                filterEnd: end,
            };
        }
        if (rawRange === '6M') {
            const start = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
            return { range: '6M', label: 'Last 6 Months', filterStart: start, filterEnd: endOfToday };
        }
        if (rawRange === '7M') {
            const start = new Date(now.getFullYear(), now.getMonth() - 6, 1, 0, 0, 0, 0);
            return { range: '7M', label: 'Last 7 Months', filterStart: start, filterEnd: endOfToday };
        }
        if (rawRange === '12M') {
            const start = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0, 0);
            return { range: '12M', label: 'Last 12 Months', filterStart: start, filterEnd: endOfToday };
        }
        if (rawRange === 'THIS_YEAR') {
            const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
            return { range: 'THIS_YEAR', label: `Year ${now.getFullYear()}`, filterStart: start, filterEnd: endOfToday };
        }
        if (rawRange === 'FY') {
            const fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
            const start = new Date(fyStartYear, 3, 1, 0, 0, 0, 0);
            return {
                range: 'FY',
                label: `FY ${fyStartYear}-${String(fyStartYear + 1).slice(-2)} (Apr Onwards)`,
                filterStart: start,
                filterEnd: endOfToday,
            };
        }
        return {
            range: 'ALL',
            label: 'From Day One (All Time)',
            filterStart: null,
            filterEnd: endOfToday,
        };
    }
    async computeSalesReportData(params, includeLedger = false) {
        const resolved = this.resolveSalesRange(params);
        const { filterStart, filterEnd } = resolved;
        const invoiceWhere = { status: { in: ['PAID', 'PARTIAL'] } };
        const cafeWhere = {
            status: { not: 'CANCELLED' },
            OR: [
                { paymentStatus: { in: ['PAID', 'PARTIAL'] } },
                { status: 'COMPLETED' },
            ],
        };
        const expenseWhere = {};
        const salaryWhere = {};
        const membershipWhere = {};
        if (filterStart) {
            invoiceWhere.AND = [
                {
                    OR: [
                        { paidDate: { gte: filterStart, lte: filterEnd } },
                        { AND: [{ paidDate: null }, { createdAt: { gte: filterStart, lte: filterEnd } }] },
                    ],
                },
            ];
            cafeWhere.createdAt = { gte: filterStart, lte: filterEnd };
            expenseWhere.date = { gte: filterStart, lte: filterEnd };
            salaryWhere.createdAt = { gte: filterStart, lte: filterEnd };
            membershipWhere.startDate = { gte: filterStart, lte: filterEnd };
        }
        const [expenseList, salaryAggregate, cafeOrdersList, invoices, activeMembersCount, newMemberships, earliestInvAgg, earliestCafeAgg,] = await Promise.all([
            this.prisma.expense.findMany({
                where: expenseWhere,
                include: { category: { select: { name: true } } },
            }),
            this.prisma.salarySlip.aggregate({
                where: salaryWhere,
                _sum: { netPay: true },
            }),
            this.prisma.cafeOrder.findMany({
                where: cafeWhere,
                orderBy: { createdAt: 'asc' },
            }),
            this.prisma.invoice.findMany({
                where: invoiceWhere,
                include: {
                    plan: true,
                    subscription: { include: { plan: true } },
                    ...(includeLedger
                        ? {
                            member: {
                                select: { id: true, memberId: true, firstName: true, lastName: true },
                            },
                        }
                        : {}),
                },
                orderBy: { createdAt: 'asc' },
            }),
            this.prisma.member.count({ where: { status: 'ACTIVE' } }),
            this.prisma.memberSubscription.count({ where: membershipWhere }),
            filterStart && typeof this.prisma.invoice.aggregate === 'function'
                ? this.prisma.invoice.aggregate({
                    where: { status: { in: ['PAID', 'PARTIAL'] } },
                    _min: { paidDate: true, createdAt: true },
                })
                : Promise.resolve(null),
            filterStart && typeof this.prisma.cafeOrder.aggregate === 'function'
                ? this.prisma.cafeOrder.aggregate({
                    where: {
                        status: { not: 'CANCELLED' },
                        OR: [{ paymentStatus: { in: ['PAID', 'PARTIAL'] } }, { status: 'COMPLETED' }],
                    },
                    _min: { createdAt: true },
                })
                : Promise.resolve(null),
        ]);
        let invoiceRevenue = 0;
        let ptSales = 0;
        let otherInvoiceSales = 0;
        const planSales = {};
        const minCandidateDates = [];
        if (earliestInvAgg?._min?.paidDate)
            minCandidateDates.push(new Date(earliestInvAgg._min.paidDate));
        if (earliestInvAgg?._min?.createdAt)
            minCandidateDates.push(new Date(earliestInvAgg._min.createdAt));
        if (earliestCafeAgg?._min?.createdAt)
            minCandidateDates.push(new Date(earliestCafeAgg._min.createdAt));
        let earliestTxInFiltered = null;
        const registerFilteredDate = (d) => {
            if (!earliestTxInFiltered || d < earliestTxInFiltered) {
                earliestTxInFiltered = d;
            }
        };
        const ledgerRows = [];
        invoices.forEach((inv) => {
            const collected = this.getInvoiceCollectedAmount(inv);
            if (collected <= 0)
                return;
            const txDate = new Date(inv.paidDate || inv.createdAt);
            registerFilteredDate(txDate);
            invoiceRevenue += collected;
            const planName = inv.plan?.name || inv.subscription?.plan?.name;
            let categoryLabel = 'Membership & Other Bills';
            if (planName) {
                planSales[planName] = this.round2((planSales[planName] || 0) + collected);
                categoryLabel = planName;
            }
            else if (this.isPtInvoice(inv)) {
                ptSales = this.round2(ptSales + collected);
                categoryLabel = 'Personal Training';
            }
            else {
                otherInvoiceSales = this.round2(otherInvoiceSales + collected);
            }
            if (includeLedger) {
                const mName = inv.member
                    ? `${inv.member.firstName || ''} ${inv.member.lastName && inv.member.lastName !== '-' ? inv.member.lastName : ''}`.trim()
                    : 'Walk-in / Unknown';
                ledgerRows.push({
                    date: txDate.toISOString(),
                    number: inv.invoiceNumber || inv.id?.slice(0, 8) || '-',
                    memberCode: inv.member?.memberId || '-',
                    memberName: mName,
                    category: categoryLabel,
                    paymentMethod: inv.paymentMethod || '-',
                    amount: this.round2(collected),
                });
            }
        });
        const merchandiseSales = this.round2(cafeOrdersList.reduce((sum, co) => {
            const paid = Number(co.paidAmount || 0);
            const amt = paid > 0 ? paid : Number(co.totalAmount || 0);
            if (amt > 0) {
                const txDate = new Date(co.createdAt);
                registerFilteredDate(txDate);
                if (includeLedger) {
                    ledgerRows.push({
                        date: txDate.toISOString(),
                        number: co.orderNumber || co.id?.slice(0, 8) || 'CAFE',
                        memberCode: '-',
                        memberName: co.customerName || 'Cafe Customer',
                        category: 'Merchandise & Cafe',
                        paymentMethod: co.paymentMethod || 'CASH',
                        amount: this.round2(amt),
                    });
                }
            }
            return sum + amt;
        }, 0));
        const totalRevenue = this.round2(invoiceRevenue + merchandiseSales);
        const avgRevenuePerUser = activeMembersCount > 0 ? Math.round(totalRevenue / activeMembersCount) : 0;
        const expenseByCategory = {};
        let operatingExpenses = 0;
        expenseList.forEach((exp) => {
            const amt = this.round2(exp.amount || 0);
            operatingExpenses += amt;
            const catName = exp.category?.name || 'General Expense';
            expenseByCategory[catName] = this.round2((expenseByCategory[catName] || 0) + amt);
        });
        operatingExpenses = this.round2(operatingExpenses);
        const payrollExpense = this.round2(salaryAggregate._sum.netPay || 0);
        if (payrollExpense > 0) {
            expenseByCategory['Payroll (Staff Salaries)'] = payrollExpense;
        }
        const totalExpenses = this.round2(operatingExpenses + payrollExpense);
        const expenseBreakdown = Object.entries(expenseByCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([category, amount]) => ({
            category,
            amount: this.round2(amount),
            pct: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
        }));
        const overallEarliestDate = minCandidateDates.length > 0
            ? new Date(Math.min(...minCandidateDates.map((d) => d.getTime())))
            : earliestTxInFiltered;
        const trendStartSource = filterStart ||
            overallEarliestDate ||
            new Date(filterEnd.getFullYear(), filterEnd.getMonth() - 6, 1);
        const trendStart = new Date(trendStartSource.getFullYear(), trendStartSource.getMonth(), 1, 0, 0, 0, 0);
        const trendEnd = new Date(filterEnd.getFullYear(), filterEnd.getMonth(), 1, 0, 0, 0, 0);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const bucketMap = new Map();
        const cursor = new Date(trendStart);
        let safety = 0;
        while (cursor <= trendEnd && safety < 120) {
            safety++;
            const y = cursor.getFullYear();
            const m = cursor.getMonth();
            const key = `${y}-${String(m + 1).padStart(2, '0')}`;
            const label = `${monthNames[m]} ${String(y).slice(-2)}`;
            bucketMap.set(key, {
                monthKey: key,
                label,
                membershipRevenue: 0,
                ptRevenue: 0,
                otherRevenue: 0,
                cafeSales: 0,
                totalRevenue: 0,
                collectionCount: 0,
            });
            cursor.setMonth(cursor.getMonth() + 1);
        }
        invoices.forEach((inv) => {
            const collected = this.getInvoiceCollectedAmount(inv);
            if (collected <= 0)
                return;
            const d = new Date(inv.paidDate || inv.createdAt);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const bucket = bucketMap.get(key);
            if (!bucket)
                return;
            const planName = inv.plan?.name || inv.subscription?.plan?.name;
            if (planName) {
                bucket.membershipRevenue = this.round2(bucket.membershipRevenue + collected);
            }
            else if (this.isPtInvoice(inv)) {
                bucket.ptRevenue = this.round2(bucket.ptRevenue + collected);
            }
            else {
                bucket.otherRevenue = this.round2(bucket.otherRevenue + collected);
            }
            bucket.totalRevenue = this.round2(bucket.totalRevenue + collected);
            bucket.collectionCount += 1;
        });
        cafeOrdersList.forEach((co) => {
            const paid = Number(co.paidAmount || 0);
            const amt = paid > 0 ? paid : Number(co.totalAmount || 0);
            if (amt <= 0)
                return;
            const d = new Date(co.createdAt);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const bucket = bucketMap.get(key);
            if (!bucket)
                return;
            bucket.cafeSales = this.round2(bucket.cafeSales + amt);
            bucket.totalRevenue = this.round2(bucket.totalRevenue + amt);
            bucket.collectionCount += 1;
        });
        const monthlyBreakdown = Array.from(bucketMap.values());
        const months = monthlyBreakdown.map((b) => b.label);
        const trendData = monthlyBreakdown.map((b) => this.round2(b.totalRevenue));
        const categories = Object.keys(planSales)
            .sort((a, b) => planSales[b] - planSales[a])
            .map((name) => ({
            name,
            rawValue: this.round2(planSales[name]),
            val: this.formatInrVal(planSales[name]),
            pct: totalRevenue > 0 ? `${Math.round((planSales[name] / totalRevenue) * 100)}%` : '0%',
        }));
        if (ptSales > 0) {
            categories.push({
                name: 'Personal Training',
                rawValue: ptSales,
                val: this.formatInrVal(ptSales),
                pct: totalRevenue > 0 ? `${Math.round((ptSales / totalRevenue) * 100)}%` : '0%',
            });
        }
        if (otherInvoiceSales > 0) {
            categories.push({
                name: 'Membership & Other Bills',
                rawValue: otherInvoiceSales,
                val: this.formatInrVal(otherInvoiceSales),
                pct: totalRevenue > 0 ? `${Math.round((otherInvoiceSales / totalRevenue) * 100)}%` : '0%',
            });
        }
        if (merchandiseSales > 0) {
            categories.push({
                name: 'Merchandise & Cafe',
                rawValue: merchandiseSales,
                val: this.formatInrVal(merchandiseSales),
                pct: totalRevenue > 0 ? `${Math.round((merchandiseSales / totalRevenue) * 100)}%` : '0%',
            });
        }
        return {
            totalRevenue,
            invoiceRevenue: this.round2(invoiceRevenue),
            newMemberships,
            avgRevenuePerUser,
            ptSales,
            merchandiseSales,
            operatingExpenses,
            payrollExpense,
            expenses: totalExpenses,
            netIncome: this.round2(totalRevenue - totalExpenses),
            expenseBreakdown,
            trendMonths: months,
            trendData,
            monthlyBreakdown,
            categories,
            rangeInfo: {
                range: resolved.range,
                label: resolved.label,
                startDate: this.formatYyyyMmDd(filterStart || trendStart),
                endDate: this.formatYyyyMmDd(filterEnd),
                earliestDate: overallEarliestDate
                    ? this.formatYyyyMmDd(overallEarliestDate)
                    : null,
                monthCount: monthlyBreakdown.length,
            },
            ledgerRows: includeLedger
                ? ledgerRows.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                : undefined,
        };
    }
    async getSalesOverview(params) {
        return this.computeSalesReportData(params, false);
    }
    async exportSalesCsv(params) {
        const r = await this.computeSalesReportData(params, true);
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const fromStr = r.rangeInfo.startDate.slice(0, 10);
        const toStr = r.rangeInfo.endDate.slice(0, 10);
        const filename = `Atlas_Sales_Report_${fromStr}_to_${toStr}.csv`;
        const lines = [];
        lines.push([esc('ATLAS FITNESS ELITE - SALES & REVENUE SHEET')].join(','));
        lines.push([esc('Selected Period'), esc(`${r.rangeInfo.label} (${fromStr} to ${toStr})`)].join(','));
        lines.push([esc('Months Covered'), r.rangeInfo.monthCount].join(','));
        lines.push([esc('Total Revenue (INR)'), r.totalRevenue.toFixed(2)].join(','));
        lines.push([esc('Membership & Invoice Collections (INR)'), r.invoiceRevenue.toFixed(2)].join(','));
        lines.push([esc('Cafe & Merchandise Sales (INR)'), r.merchandiseSales.toFixed(2)].join(','));
        lines.push([esc('New Memberships'), r.newMemberships].join(','));
        lines.push([esc('Avg Revenue / Active User (INR)'), r.avgRevenuePerUser.toFixed(2)].join(','));
        lines.push('');
        lines.push([esc('SECTION 1: MONTH-BY-MONTH REVENUE SHEET')].join(','));
        lines.push([
            'Month',
            'Memberships (INR)',
            'Personal Training (INR)',
            'Other Bills (INR)',
            'Cafe & Merchandise (INR)',
            'Total Revenue (INR)',
            'Collections Count',
            'Share %',
        ].map(esc).join(','));
        for (const m of r.monthlyBreakdown) {
            const share = r.totalRevenue > 0 ? `${Math.round((m.totalRevenue / r.totalRevenue) * 100)}%` : '0%';
            lines.push([
                esc(m.label),
                m.membershipRevenue.toFixed(2),
                m.ptRevenue.toFixed(2),
                m.otherRevenue.toFixed(2),
                m.cafeSales.toFixed(2),
                m.totalRevenue.toFixed(2),
                m.collectionCount,
                esc(share),
            ].join(','));
        }
        lines.push('');
        lines.push([esc('SECTION 2: SALES BY PLAN / CATEGORY')].join(','));
        lines.push([esc('Category'), esc('Revenue (INR)'), esc('Percentage')].join(','));
        for (const cat of r.categories) {
            lines.push([esc(cat.name), Number(cat.rawValue || 0).toFixed(2), esc(cat.pct)].join(','));
        }
        lines.push('');
        lines.push([esc('SECTION 3: ITEMIZED COLLECTIONS LEDGER')].join(','));
        lines.push([
            'Date',
            'Receipt / Invoice #',
            'Member ID',
            'Member Name',
            'Plan / Category',
            'Payment Method',
            'Collected Amount (INR)',
        ].map(esc).join(','));
        for (const tx of r.ledgerRows || []) {
            lines.push([
                esc(new Date(tx.date).toLocaleDateString('en-IN')),
                esc(tx.number),
                esc(tx.memberCode),
                esc(tx.memberName),
                esc(tx.category),
                esc(tx.paymentMethod),
                tx.amount.toFixed(2),
            ].join(','));
        }
        return { csv: '\uFEFF' + lines.join('\n'), filename };
    }
    async exportSalesDocx(params) {
        const [r, rawCompany] = await Promise.all([
            this.computeSalesReportData(params, true),
            this.prisma.companySettings.findFirst(),
        ]);
        const branding = (0, atlas_branding_1.resolveCompanyBranding)(rawCompany);
        const fromStr = r.rangeInfo.startDate.slice(0, 10);
        const toStr = r.rangeInfo.endDate.slice(0, 10);
        const filename = `Atlas_Sales_Report_${fromStr}_to_${toStr}.docx`;
        const buffer = await (0, auditor_document_helper_1.buildSalesDocxBuffer)({
            company: {
                name: branding.companyName,
                gstin: branding.gstNumber,
                address: branding.address,
                phone: branding.companyContact,
                email: branding.email,
            },
            rangeInfo: r.rangeInfo,
            totalRevenue: r.totalRevenue,
            invoiceRevenue: r.invoiceRevenue,
            merchandiseSales: r.merchandiseSales,
            newMemberships: r.newMemberships,
            avgRevenuePerUser: r.avgRevenuePerUser,
            operatingExpenses: r.operatingExpenses,
            payrollExpense: r.payrollExpense,
            netIncome: r.netIncome,
            monthlyBreakdown: r.monthlyBreakdown,
            categories: r.categories,
            ledgerRows: r.ledgerRows,
        });
        return { buffer, filename };
    }
    async exportSalesPdf(params) {
        const r = await this.computeSalesReportData(params, true);
        const fromStr = r.rangeInfo.startDate.slice(0, 10);
        const toStr = r.rangeInfo.endDate.slice(0, 10);
        const filename = `Atlas_Sales_Report_${fromStr}_to_${toStr}.pdf`;
        return new Promise((resolve, reject) => {
            try {
                const doc = new pdfkit_1.default({ margin: 35, layout: 'landscape', size: 'A4' });
                const chunks = [];
                doc.on('data', (c) => chunks.push(c));
                doc.on('end', () => resolve({ buffer: Buffer.concat(chunks), filename }));
                doc.on('error', reject);
                doc.fontSize(16).fillColor('#DC2626').text('ATLAS FITNESS ELITE - SALES & REVENUE SHEET', { align: 'center' });
                doc.fontSize(9).fillColor('#475569').text(`Period: ${r.rangeInfo.label} (${fromStr} to ${toStr})  |  Generated: ${new Date().toLocaleDateString('en-IN')}`, { align: 'center' });
                doc.moveDown(0.7);
                doc.fontSize(10).fillColor('#0F172A').text(`Total Revenue: Rs. ${r.totalRevenue.toLocaleString('en-IN')}   |   Memberships: ${r.newMemberships}   |   Avg/User: Rs. ${r.avgRevenuePerUser.toLocaleString('en-IN')}   |   Cafe: Rs. ${r.merchandiseSales.toLocaleString('en-IN')}`);
                doc.moveDown(0.7);
                doc.fontSize(11).fillColor('#0F172A').text('Month-by-Month Revenue Breakdown', { underline: true });
                doc.moveDown(0.3);
                const drawMonthlyHeader = (yPos) => {
                    doc.rect(35, yPos, 770, 18).fill('#F1F5F9');
                    doc.fillColor('#0F172A').fontSize(8.5);
                    doc.text('Month', 42, yPos + 5);
                    doc.text('Memberships', 140, yPos + 5, { width: 100, align: 'right' });
                    doc.text('Personal Training', 255, yPos + 5, { width: 100, align: 'right' });
                    doc.text('Other Bills', 370, yPos + 5, { width: 90, align: 'right' });
                    doc.text('Cafe Sales', 475, yPos + 5, { width: 90, align: 'right' });
                    doc.text('Total Revenue', 580, yPos + 5, { width: 110, align: 'right' });
                    doc.text('Count', 710, yPos + 5, { width: 70, align: 'right' });
                };
                let y = doc.y;
                drawMonthlyHeader(y);
                y += 22;
                doc.fontSize(8.5).fillColor('#334155');
                for (const m of r.monthlyBreakdown) {
                    if (y > 540) {
                        doc.addPage({ layout: 'landscape', margin: 35 });
                        y = 40;
                        drawMonthlyHeader(y);
                        y += 22;
                        doc.fontSize(8.5).fillColor('#334155');
                    }
                    doc.text(m.label, 42, y);
                    doc.text(`Rs. ${m.membershipRevenue.toLocaleString('en-IN')}`, 140, y, { width: 100, align: 'right' });
                    doc.text(`Rs. ${m.ptRevenue.toLocaleString('en-IN')}`, 255, y, { width: 100, align: 'right' });
                    doc.text(`Rs. ${m.otherRevenue.toLocaleString('en-IN')}`, 370, y, { width: 90, align: 'right' });
                    doc.text(`Rs. ${m.cafeSales.toLocaleString('en-IN')}`, 475, y, { width: 90, align: 'right' });
                    doc.text(`Rs. ${m.totalRevenue.toLocaleString('en-IN')}`, 580, y, { width: 110, align: 'right' });
                    doc.text(String(m.collectionCount), 710, y, { width: 70, align: 'right' });
                    y += 16;
                }
                doc.end();
            }
            catch (err) {
                reject(err);
            }
        });
    }
    async generateComprehensiveReport(timeframe, dateString) {
        const targetDate = new Date(dateString);
        let startDate;
        let endDate;
        if (timeframe === 'daily') {
            startDate = new Date(targetDate.setHours(0, 0, 0, 0));
            endDate = new Date(targetDate.setHours(23, 59, 59, 999));
        }
        else if (timeframe === 'weekly') {
            const day = targetDate.getDay();
            const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1);
            startDate = new Date(targetDate.setDate(diff));
            startDate.setHours(0, 0, 0, 0);
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
            endDate.setHours(23, 59, 59, 999);
        }
        else if (timeframe === 'monthly') {
            startDate = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
            endDate = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0, 23, 59, 59, 999);
        }
        else {
            startDate = new Date(targetDate.getFullYear(), 0, 1);
            endDate = new Date(targetDate.getFullYear(), 11, 31, 23, 59, 59, 999);
        }
        const dateFilter = {
            gte: startDate,
            lte: endDate,
        };
        const [invoices, expenses, salarySlips, attendanceRecords, cafeOrders, ptSessions, cleaningTasks, faultReports, newMemberships, activeMembersCount] = await Promise.all([
            this.prisma.invoice.findMany({
                where: { status: { in: ['PAID', 'PARTIAL'] }, createdAt: dateFilter },
                include: { plan: true, subscription: { include: { plan: true } } },
            }),
            this.prisma.expense.findMany({ where: { date: dateFilter } }),
            this.prisma.salarySlip.findMany({ where: { createdAt: dateFilter } }),
            this.prisma.attendance.findMany({ where: { date: dateFilter } }),
            this.prisma.cafeOrder.findMany({
                where: {
                    createdAt: dateFilter,
                    status: { not: 'CANCELLED' },
                    OR: [
                        { paymentStatus: { in: ['PAID', 'PARTIAL'] } },
                        { status: 'COMPLETED' },
                    ],
                },
            }),
            this.prisma.pTSession.findMany({ where: { date: dateFilter } }),
            this.prisma.cleaningTask.findMany({ where: { createdAt: dateFilter } }),
            this.prisma.faultReport.findMany({ where: { createdAt: dateFilter } }),
            this.prisma.memberSubscription.count({ where: { startDate: dateFilter } }),
            this.prisma.member.count({ where: { status: 'ACTIVE' } })
        ]);
        const revenue = this.round2(invoices.reduce((sum, inv) => sum + this.getInvoiceCollectedAmount(inv), 0));
        const totalExpenses = this.round2(expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0));
        const totalPayroll = this.round2(salarySlips.reduce((sum, slip) => sum + Number(slip.netPay || 0), 0));
        const totalPresent = attendanceRecords.filter(a => a.status === 'PRESENT').length;
        const totalAbsent = attendanceRecords.filter(a => a.status === 'ABSENT' || a.status === 'LEAVE').length;
        const cafeRevenue = this.round2(cafeOrders.reduce((sum, order) => {
            const paid = Number(order.paidAmount || 0);
            return sum + (paid > 0 ? paid : Number(order.totalAmount || 0));
        }, 0));
        const completedPTSessions = ptSessions.filter(s => s.status === 'COMPLETED').length;
        const cancelledPTSessions = ptSessions.filter(s => s.status === 'CANCELLED' || s.status === 'NO_SHOW').length;
        const ptInvoices = invoices.filter(inv => this.isPtInvoice(inv));
        const ptRevenue = this.round2(ptInvoices.reduce((sum, inv) => sum + this.getInvoiceCollectedAmount(inv), 0));
        const completedCleaning = cleaningTasks.filter(t => t.isCompleted).length;
        const totalCleaning = cleaningTasks.length;
        const resolvedFaults = faultReports.filter(f => f.status === 'RESOLVED').length;
        const totalFaults = faultReports.length;
        return {
            timeframe,
            startDate,
            endDate,
            metrics: {
                revenue,
                expenses: totalExpenses,
                payroll: totalPayroll,
                netIncome: this.round2(revenue + cafeRevenue - totalExpenses - totalPayroll),
                attendance: {
                    present: totalPresent,
                    absent: totalAbsent,
                },
                cafe: {
                    revenue: cafeRevenue,
                    orders: cafeOrders.length,
                },
                pt: {
                    revenue: ptRevenue,
                    completedSessions: completedPTSessions,
                    cancelledSessions: cancelledPTSessions,
                },
                cleaning: {
                    completed: completedCleaning,
                    total: totalCleaning,
                    completionRate: totalCleaning > 0 ? (completedCleaning / totalCleaning) * 100 : 0
                },
                maintenance: {
                    resolved: resolvedFaults,
                    total: totalFaults,
                    resolutionRate: totalFaults > 0 ? (resolvedFaults / totalFaults) * 100 : 0
                },
                members: {
                    new: newMemberships,
                    active: activeMembersCount,
                }
            }
        };
    }
    resolveDateRange(params) {
        const tf = String(params.timeframe || 'monthly').toLowerCase();
        const now = new Date();
        const inferPurpose = (fallback) => params.purpose ? String(params.purpose).toUpperCase() : fallback;
        if (tf === 'custom' && params.startDate && params.endDate) {
            const parsedStart = this.parseSalesDateInput(params.startDate, false) || new Date(now.getFullYear(), now.getMonth(), 1);
            const parsedEnd = this.parseSalesDateInput(params.endDate, true) || new Date();
            const [start, end] = parsedStart <= parsedEnd ? [parsedStart, parsedEnd] : [parsedEnd, parsedStart];
            return {
                start,
                end,
                timeframe: 'custom',
                purpose: inferPurpose('GENERAL'),
                label: 'Custom Date Range',
                slug: `${this.formatYyyyMmDd(start)}_to_${this.formatYyyyMmDd(end)}`,
            };
        }
        if (tf === 'all') {
            const end = new Date(now);
            end.setHours(23, 59, 59, 999);
            return {
                start: null,
                end,
                timeframe: 'all',
                purpose: inferPurpose('IT'),
                label: 'Since Start (All Time)',
                slug: 'All_Time',
            };
        }
        if (tf === 'fy') {
            let fyStartYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
            if (params.fy) {
                const match = String(params.fy).match(/(\d{4})/);
                if (match)
                    fyStartYear = Number(match[1]);
            }
            else if (params.date) {
                const ref = this.parseSalesDateInput(params.date, false) || now;
                fyStartYear = ref.getMonth() >= 3 ? ref.getFullYear() : ref.getFullYear() - 1;
            }
            const start = new Date(fyStartYear, 3, 1, 0, 0, 0, 0);
            const end = new Date(fyStartYear + 1, 2, 31, 23, 59, 59, 999);
            const fyTag = `${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`;
            return {
                start,
                end,
                timeframe: 'fy',
                purpose: inferPurpose('IT'),
                label: `FY ${fyTag} (Apr ${fyStartYear} – Mar ${fyStartYear + 1})`,
                slug: `FY_${fyTag}`,
            };
        }
        if (tf === 'yearly') {
            let targetYear = now.getFullYear();
            if (params.year && /^\d{4}$/.test(String(params.year).trim())) {
                targetYear = Number(params.year);
            }
            else if (params.date) {
                const ref = this.parseSalesDateInput(params.date, false);
                if (ref)
                    targetYear = ref.getFullYear();
            }
            const start = new Date(targetYear, 0, 1, 0, 0, 0, 0);
            const end = new Date(targetYear, 11, 31, 23, 59, 59, 999);
            return {
                start,
                end,
                timeframe: 'yearly',
                purpose: inferPurpose('IT'),
                label: `Calendar Year ${targetYear} (Jan – Dec)`,
                slug: `Year_${targetYear}`,
            };
        }
        let mYear = now.getFullYear();
        let mMonth = now.getMonth();
        if (params.month && /^\d{4}-\d{2}$/.test(String(params.month).trim())) {
            const [yStr, mStr] = String(params.month).trim().split('-');
            mYear = Number(yStr);
            mMonth = Math.max(0, Math.min(11, Number(mStr) - 1));
        }
        else if (params.date) {
            const ref = this.parseSalesDateInput(params.date, false);
            if (ref) {
                mYear = ref.getFullYear();
                mMonth = ref.getMonth();
            }
        }
        const start = new Date(mYear, mMonth, 1, 0, 0, 0, 0);
        const end = new Date(mYear, mMonth + 1, 0, 23, 59, 59, 999);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const ym = `${mYear}-${String(mMonth + 1).padStart(2, '0')}`;
        return {
            start,
            end,
            timeframe: 'monthly',
            purpose: inferPurpose('GST'),
            label: `${monthNames[mMonth]} ${mYear} (Monthly GST)`,
            slug: ym,
        };
    }
    getAuditorExportFilename(params, ext) {
        const resolved = this.resolveDateRange(params);
        return `Atlas_CA_${resolved.purpose}_${resolved.slug}.${ext}`;
    }
    async getAuditorReport(params) {
        const { start, end, timeframe, purpose, label } = this.resolveDateRange(params);
        const invoiceWhere = start
            ? {
                OR: [
                    { paidDate: { gte: start, lte: end } },
                    { AND: [{ paidDate: null }, { createdAt: { gte: start, lte: end } }] },
                ],
            }
            : {};
        const cafeWhere = {
            status: { not: 'CANCELLED' },
            ...(start ? { createdAt: { gte: start, lte: end } } : {}),
        };
        const expenseWhere = start ? { date: { gte: start, lte: end } } : {};
        const payrollWhere = start ? { createdAt: { gte: start, lte: end } } : {};
        const [company, invoices, cafeOrders, expenses, payrolls] = await Promise.all([
            this.prisma.companySettings.findFirst(),
            this.prisma.invoice.findMany({
                where: invoiceWhere,
                include: {
                    member: true,
                    plan: true,
                    subscription: { include: { plan: true } },
                },
                orderBy: { createdAt: 'asc' },
            }),
            this.prisma.cafeOrder.findMany({
                where: cafeWhere,
                include: { items: true },
                orderBy: { createdAt: 'asc' },
            }),
            this.prisma.expense.findMany({
                where: expenseWhere,
                include: { category: true },
                orderBy: { date: 'asc' },
            }),
            this.prisma.salarySlip.findMany({
                where: payrollWhere,
            }),
        ]);
        const branding = (0, atlas_branding_1.resolveCompanyBranding)(company);
        const auditableInvoices = invoices.filter((inv) => !this.isPtInvoice(inv));
        let invBase = 0;
        let invDiscount = 0;
        let invTaxable = 0;
        let invCgst = 0;
        let invSgst = 0;
        let invLateFee = 0;
        let invTotal = 0;
        let invPaid = 0;
        let invDue = 0;
        const b2b = { count: 0, taxable: 0, cgst: 0, sgst: 0, total: 0 };
        const b2c = { count: 0, taxable: 0, cgst: 0, sgst: 0, total: 0 };
        const paymentModes = {};
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthlyMap = new Map();
        const ensureMonthBucket = (rawDate) => {
            const d = new Date(rawDate);
            const y = d.getFullYear();
            const m = d.getMonth();
            const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
            if (!monthlyMap.has(monthKey)) {
                monthlyMap.set(monthKey, {
                    monthKey,
                    label: `${monthNames[m]} ${y}`,
                    invoiceCount: 0,
                    cafeCount: 0,
                    membershipTaxable: 0,
                    cafeTaxable: 0,
                    totalTaxable: 0,
                    cgst: 0,
                    sgst: 0,
                    totalGst: 0,
                    grossTotal: 0,
                    collected: 0,
                    outflow: 0,
                    netProfit: 0,
                });
            }
            return monthlyMap.get(monthKey);
        };
        const invoiceLedger = auditableInvoices.map((inv) => {
            const rawAmount = Number(inv.amount || 0);
            const discSetting = Number(inv.discount || 0);
            const lateFee = Number(inv.lateFee || 0);
            const rawGst = Number(inv.gstAmount || 0);
            let cgst = Number(inv.cgst || 0);
            let sgst = Number(inv.sgst || 0);
            if (cgst === 0 && sgst === 0 && rawGst > 0) {
                cgst = this.round2(rawGst / 2);
                sgst = this.round2(rawGst / 2);
            }
            const gstTotal = this.round2(cgst + sgst);
            const total = this.round2(Number(inv.totalAmount > 0 ? inv.totalAmount : rawAmount + gstTotal + lateFee));
            const isOldNetAmount = Math.abs(total - (rawAmount + gstTotal + lateFee)) < 0.1;
            let base = rawAmount;
            let discVal = 0;
            if (discSetting > 0) {
                if (isOldNetAmount) {
                    if (inv.discountType === 'PERCENTAGE' && discSetting < 100) {
                        base = rawAmount / (1 - discSetting / 100);
                        discVal = base * (discSetting / 100);
                    }
                    else {
                        discVal = discSetting;
                        base = rawAmount + discSetting;
                    }
                }
                else {
                    discVal =
                        inv.discountType === 'PERCENTAGE' ? (base * discSetting) / 100 : discSetting;
                }
            }
            base = this.round2(base);
            discVal = this.round2(discVal);
            const taxable = this.round2(Math.max(0, base - discVal));
            let paid = Number(inv.paidAmount || 0);
            if (String(inv.status || '').toUpperCase() === 'PAID') {
                paid = total;
            }
            paid = this.round2(paid);
            const due = this.round2(Math.max(0, total - paid));
            const isB2B = Boolean(inv.memberGstNumber && String(inv.memberGstNumber).trim());
            invBase += base;
            invDiscount += discVal;
            invTaxable += taxable;
            invCgst += cgst;
            invSgst += sgst;
            invLateFee += lateFee;
            invTotal += total;
            invPaid += paid;
            invDue += due;
            const bucket = isB2B ? b2b : b2c;
            bucket.count += 1;
            bucket.taxable += taxable;
            bucket.cgst += cgst;
            bucket.sgst += sgst;
            bucket.total += total;
            if (paid > 0) {
                const mode = (inv.paymentMethod || 'OTHER').toUpperCase();
                if (!paymentModes[mode])
                    paymentModes[mode] = { count: 0, amount: 0 };
                paymentModes[mode].count += 1;
                paymentModes[mode].amount += paid;
            }
            const mb = ensureMonthBucket(inv.paidDate || inv.createdAt);
            mb.invoiceCount += 1;
            mb.membershipTaxable = this.round2(mb.membershipTaxable + taxable);
            mb.totalTaxable = this.round2(mb.totalTaxable + taxable);
            mb.cgst = this.round2(mb.cgst + cgst);
            mb.sgst = this.round2(mb.sgst + sgst);
            mb.totalGst = this.round2(mb.totalGst + gstTotal);
            mb.grossTotal = this.round2(mb.grossTotal + total);
            mb.collected = this.round2(mb.collected + paid);
            const cleanLast = inv.member?.lastName && inv.member.lastName !== '-' ? inv.member.lastName : '';
            const memberName = inv.member
                ? `${inv.member.firstName || ''} ${cleanLast}`.trim() || 'Unknown'
                : 'Unknown';
            return {
                id: inv.id,
                invoiceNumber: inv.invoiceNumber || inv.id.slice(0, 8).toUpperCase(),
                invoiceDate: inv.createdAt,
                paidDate: inv.paidDate,
                memberCode: inv.member?.memberId || 'N/A',
                memberName,
                memberPhone: inv.member?.mobile || '',
                memberGstin: inv.memberGstNumber || inv.member?.gstNumber || '',
                memberPan: inv.memberPanNumber || inv.member?.panNumber || '',
                supplyType: isB2B ? 'B2B' : 'B2C',
                planName: inv.plan?.name ||
                    inv.subscription?.plan?.name ||
                    (this.isPtInvoice(inv) ? 'Personal Training' : 'Membership / Bill'),
                base,
                discount: discVal,
                taxable,
                gstRate: (0, membership_renewal_helper_1.resolveEffectiveGstRate)({
                    gstRate: inv.gstRate,
                    gstAmount: gstTotal,
                    taxableAmount: taxable,
                    fallbackRate: gstTotal > 0 ? 5 : 0,
                }),
                cgst,
                sgst,
                totalGst: gstTotal,
                lateFee,
                total,
                paid,
                due,
                status: inv.status,
                paymentMethod: inv.paymentMethod || 'N/A',
                transactionRef: inv.razorpayPaymentId || inv.transactionReference || '',
            };
        });
        let cafeTaxable = 0;
        let cafeCgst = 0;
        let cafeSgst = 0;
        let cafeTotal = 0;
        let cafePaid = 0;
        const cafeLedger = cafeOrders.map((ord) => {
            const subtotal = Number(ord.subtotal || ord.totalAmount || 0);
            const disc = Number(ord.discount || 0);
            const taxable = this.round2(Math.max(0, subtotal - disc));
            const cgst = this.round2(Number(ord.cgst || 0));
            const sgst = this.round2(Number(ord.sgst || 0));
            const total = this.round2(Number(ord.totalAmount || 0));
            let paid = Number(ord.paidAmount || 0);
            if (paid === 0 && (ord.paymentStatus === 'PAID' || ord.status === 'COMPLETED')) {
                paid = total;
            }
            paid = this.round2(paid);
            cafeTaxable += taxable;
            cafeCgst += cgst;
            cafeSgst += sgst;
            cafeTotal += total;
            cafePaid += paid;
            if (paid > 0) {
                const mode = (ord.paymentMethod || 'CASH').toUpperCase();
                if (!paymentModes[mode])
                    paymentModes[mode] = { count: 0, amount: 0 };
                paymentModes[mode].count += 1;
                paymentModes[mode].amount += paid;
            }
            const mb = ensureMonthBucket(ord.createdAt);
            mb.cafeCount += 1;
            mb.cafeTaxable = this.round2(mb.cafeTaxable + taxable);
            mb.totalTaxable = this.round2(mb.totalTaxable + taxable);
            mb.cgst = this.round2(mb.cgst + cgst);
            mb.sgst = this.round2(mb.sgst + sgst);
            mb.totalGst = this.round2(mb.totalGst + cgst + sgst);
            mb.grossTotal = this.round2(mb.grossTotal + total);
            mb.collected = this.round2(mb.collected + paid);
            return {
                orderNumber: ord.orderNumber,
                date: ord.createdAt,
                customerName: ord.customerName || 'Walk-in',
                taxable,
                cgst,
                sgst,
                total,
                paid,
                paymentStatus: ord.paymentStatus,
                paymentMethod: ord.paymentMethod || 'N/A',
            };
        });
        expenses.forEach((exp) => {
            const mb = ensureMonthBucket(exp.date);
            mb.outflow = this.round2(mb.outflow + Number(exp.amount || 0));
        });
        payrolls.forEach((pay) => {
            const mb = ensureMonthBucket(pay.createdAt);
            mb.outflow = this.round2(mb.outflow + Number(pay.netPay || 0));
        });
        const monthlySummary = Array.from(monthlyMap.values())
            .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
            .map((mb) => ({
            ...mb,
            netProfit: this.round2(mb.totalTaxable - mb.outflow),
        }));
        const totalExpenses = this.round2(expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
        const totalPayroll = this.round2(payrolls.reduce((s, p) => s + Number(p.netPay || 0), 0));
        const totalOutflow = this.round2(totalExpenses + totalPayroll);
        const totalTaxableRevenue = this.round2(invTaxable + cafeTaxable);
        const totalCgst = this.round2(invCgst + cafeCgst);
        const totalSgst = this.round2(invSgst + cafeSgst);
        const totalGstLiability = this.round2(totalCgst + totalSgst);
        const totalGrossInvoiced = this.round2(invTotal + cafeTotal);
        const totalCollected = this.round2(invPaid + cafePaid);
        const totalReceivable = this.round2(invDue + Math.max(0, cafeTotal - cafePaid));
        let effectiveStart = start || new Date();
        if (!start) {
            const allDates = [
                ...auditableInvoices.map((i) => new Date(i.paidDate || i.createdAt)),
                ...cafeOrders.map((c) => new Date(c.createdAt)),
                ...expenses.map((e) => new Date(e.date)),
            ].filter((d) => !Number.isNaN(d.getTime()));
            if (allDates.length > 0) {
                effectiveStart = new Date(Math.min(...allDates.map((d) => d.getTime())));
            }
        }
        return {
            company: {
                name: branding.companyName,
                gstin: branding.gstNumber,
                address: branding.address,
                email: branding.email,
                phone: branding.companyContact,
            },
            period: { timeframe, purpose, label, startDate: effectiveStart, endDate: end },
            summary: {
                membershipBase: this.round2(invBase),
                membershipDiscount: this.round2(invDiscount),
                membershipTaxable: this.round2(invTaxable),
                cafeTaxable: this.round2(cafeTaxable),
                totalTaxableRevenue,
                totalCgst,
                totalSgst,
                totalGstLiability,
                invLateFee: this.round2(invLateFee),
                totalGrossInvoiced,
                totalCollected,
                totalReceivable,
                operatingExpenses: totalExpenses,
                payrollExpense: totalPayroll,
                totalOutflow,
                netAccrualProfit: this.round2(totalTaxableRevenue - totalOutflow),
                netCashFlow: this.round2(totalCollected - totalOutflow),
            },
            gstBreakdown: { b2b, b2c },
            paymentModes: Object.entries(paymentModes).map(([mode, v]) => ({
                mode,
                count: v.count,
                amount: this.round2(v.amount),
            })),
            monthlySummary,
            invoiceLedger,
            cafeLedger,
            expenseLedger: expenses.map((e) => ({
                date: e.date,
                category: e.category?.name || 'General',
                description: e.description || '',
                amount: this.round2(Number(e.amount || 0)),
            })),
        };
    }
    async exportAuditorDocx(params) {
        const r = await this.getAuditorReport(params);
        const buffer = await (0, auditor_document_helper_1.buildAuditorDocxBuffer)(r);
        const filename = this.getAuditorExportFilename(params, 'docx');
        return { buffer, filename };
    }
    async exportAuditorCsv(params) {
        const r = await this.getAuditorReport(params);
        const s = r.summary;
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [];
        lines.push([esc(`${r.company.name} - CA AUDITOR, GST & IT FINANCIAL REPORT`)].join(','));
        lines.push([esc('Company'), esc(r.company.name), esc('GSTIN'), esc(r.company.gstin), esc('Phone'), esc(r.company.phone)].join(','));
        lines.push([esc('Address'), esc(r.company.address)].join(','));
        lines.push([
            esc('Period'),
            esc(`${r.period.label} (${new Date(r.period.startDate).toLocaleDateString('en-IN')} to ${new Date(r.period.endDate).toLocaleDateString('en-IN')})`),
        ].join(','));
        lines.push('');
        lines.push([esc('SECTION A: EXECUTIVE P&L & TAX SUMMARY (INR)')].join(','));
        lines.push([esc('Particulars'), esc('Amount (INR)')].join(','));
        lines.push([esc('Membership Gross Billing'), s.membershipBase.toFixed(2)].join(','));
        lines.push([esc('Less: Discounts Allowed'), s.membershipDiscount.toFixed(2)].join(','));
        lines.push([esc('Membership Net Taxable Value'), s.membershipTaxable.toFixed(2)].join(','));
        lines.push([esc('Cafeteria Net Taxable Sales'), s.cafeTaxable.toFixed(2)].join(','));
        lines.push([esc('Total Taxable Revenue'), s.totalTaxableRevenue.toFixed(2)].join(','));
        lines.push([esc('Output CGST'), s.totalCgst.toFixed(2)].join(','));
        lines.push([esc('Output SGST'), s.totalSgst.toFixed(2)].join(','));
        lines.push([esc('Total Output GST Liability'), s.totalGstLiability.toFixed(2)].join(','));
        lines.push([esc('Total Gross Invoiced (Incl. GST)'), s.totalGrossInvoiced.toFixed(2)].join(','));
        lines.push([esc('Total Actual Collections Received'), s.totalCollected.toFixed(2)].join(','));
        lines.push([esc('Accounts Receivable (Pending/Overdue)'), s.totalReceivable.toFixed(2)].join(','));
        lines.push([esc('Operating Expenses'), s.operatingExpenses.toFixed(2)].join(','));
        lines.push([esc('Staff Payroll'), s.payrollExpense.toFixed(2)].join(','));
        lines.push([esc('Net Accrual Profit (Excl. GST)'), s.netAccrualProfit.toFixed(2)].join(','));
        lines.push([esc('Net Cash Flow (Collections - Outflow)'), s.netCashFlow.toFixed(2)].join(','));
        lines.push('');
        lines.push([esc('SECTION B: GST B2B vs B2C SUMMARY')].join(','));
        lines.push([esc('Supply Type'), esc('Count'), esc('Taxable Value'), esc('CGST'), esc('SGST'), esc('Total Incl. GST')].join(','));
        lines.push([esc('B2B (With GSTIN)'), r.gstBreakdown.b2b.count, r.gstBreakdown.b2b.taxable.toFixed(2), r.gstBreakdown.b2b.cgst.toFixed(2), r.gstBreakdown.b2b.sgst.toFixed(2), r.gstBreakdown.b2b.total.toFixed(2)].join(','));
        lines.push([esc('B2C (Without GSTIN)'), r.gstBreakdown.b2c.count, r.gstBreakdown.b2c.taxable.toFixed(2), r.gstBreakdown.b2c.cgst.toFixed(2), r.gstBreakdown.b2c.sgst.toFixed(2), r.gstBreakdown.b2c.total.toFixed(2)].join(','));
        lines.push('');
        lines.push([esc('SECTION C: PAYMENT MODE RECONCILIATION')].join(','));
        lines.push([esc('Payment Mode'), esc('Transactions'), esc('Collected Amount (INR)')].join(','));
        for (const pm of r.paymentModes) {
            lines.push([esc(pm.mode), pm.count, pm.amount.toFixed(2)].join(','));
        }
        lines.push('');
        if (r.monthlySummary.length > 0) {
            lines.push([esc('SECTION D: MONTH-BY-MONTH GST & IT SUMMARY')].join(','));
            lines.push([
                'Month', 'Bills', 'Membership Taxable', 'Cafe Taxable', 'Total Taxable',
                'CGST', 'SGST', 'Total GST', 'Gross Total', 'Collected', 'Outflow', 'Net Profit',
            ].map(esc).join(','));
            for (const mb of r.monthlySummary) {
                lines.push([
                    esc(mb.label),
                    mb.invoiceCount + mb.cafeCount,
                    mb.membershipTaxable.toFixed(2),
                    mb.cafeTaxable.toFixed(2),
                    mb.totalTaxable.toFixed(2),
                    mb.cgst.toFixed(2),
                    mb.sgst.toFixed(2),
                    mb.totalGst.toFixed(2),
                    mb.grossTotal.toFixed(2),
                    mb.collected.toFixed(2),
                    mb.outflow.toFixed(2),
                    mb.netProfit.toFixed(2),
                ].join(','));
            }
            lines.push('');
        }
        lines.push([esc('SECTION E: ITEMIZED INVOICE LEDGER')].join(','));
        lines.push([
            'Invoice #', 'Invoice Date', 'Paid Date', 'Member ID', 'Member Name', 'Member GSTIN', 'Member PAN',
            'Supply', 'Plan', 'Base', 'Discount', 'Taxable Value', 'GST %', 'CGST', 'SGST',
            'Total GST', 'Late Fee', 'Grand Total', 'Paid', 'Balance Due', 'Status', 'Method', 'Txn Ref',
        ].map(esc).join(','));
        let tBase = 0;
        let tDisc = 0;
        let tTax = 0;
        let tCgst = 0;
        let tSgst = 0;
        let tGst = 0;
        let tLate = 0;
        let tTotal = 0;
        let tPaid = 0;
        let tDue = 0;
        for (const inv of r.invoiceLedger) {
            tBase += inv.base;
            tDisc += inv.discount;
            tTax += inv.taxable;
            tCgst += inv.cgst;
            tSgst += inv.sgst;
            tGst += inv.totalGst;
            tLate += inv.lateFee;
            tTotal += inv.total;
            tPaid += inv.paid;
            tDue += inv.due;
            lines.push([
                esc(inv.invoiceNumber),
                esc(new Date(inv.invoiceDate).toLocaleDateString('en-IN')),
                esc(inv.paidDate ? new Date(inv.paidDate).toLocaleDateString('en-IN') : ''),
                esc(inv.memberCode),
                esc(inv.memberName),
                esc(inv.memberGstin),
                esc(inv.memberPan || ''),
                esc(inv.supplyType),
                esc(inv.planName),
                inv.base.toFixed(2),
                inv.discount.toFixed(2),
                inv.taxable.toFixed(2),
                inv.gstRate,
                inv.cgst.toFixed(2),
                inv.sgst.toFixed(2),
                inv.totalGst.toFixed(2),
                inv.lateFee.toFixed(2),
                inv.total.toFixed(2),
                inv.paid.toFixed(2),
                inv.due.toFixed(2),
                esc(inv.status),
                esc(inv.paymentMethod),
                esc(inv.transactionRef),
            ].join(','));
        }
        lines.push([
            esc('TOTALS'), '', '', '', '', '', '', '', '',
            tBase.toFixed(2), tDisc.toFixed(2), tTax.toFixed(2), '',
            tCgst.toFixed(2), tSgst.toFixed(2), tGst.toFixed(2), tLate.toFixed(2),
            tTotal.toFixed(2), tPaid.toFixed(2), tDue.toFixed(2), '', '', '',
        ].join(','));
        lines.push('');
        if (r.cafeLedger.length > 0) {
            lines.push([esc('SECTION F: CAFETERIA SALES LEDGER')].join(','));
            lines.push(['Order #', 'Date', 'Customer', 'Taxable', 'CGST', 'SGST', 'Total', 'Paid', 'Status', 'Method'].map(esc).join(','));
            for (const c of r.cafeLedger) {
                lines.push([
                    esc(c.orderNumber),
                    esc(new Date(c.date).toLocaleDateString('en-IN')),
                    esc(c.customerName),
                    c.taxable.toFixed(2),
                    c.cgst.toFixed(2),
                    c.sgst.toFixed(2),
                    c.total.toFixed(2),
                    c.paid.toFixed(2),
                    esc(c.paymentStatus),
                    esc(c.paymentMethod),
                ].join(','));
            }
            lines.push('');
        }
        lines.push([esc('SECTION G: OPERATING EXPENSES & PAYROLL SCHEDULE')].join(','));
        lines.push(['Date', 'Category', 'Description', 'Amount (INR)'].map(esc).join(','));
        for (const e of r.expenseLedger) {
            lines.push([
                esc(new Date(e.date).toLocaleDateString('en-IN')),
                esc(e.category),
                esc(e.description),
                e.amount.toFixed(2),
            ].join(','));
        }
        lines.push([esc('TOTAL OPERATING EXPENSES'), '', '', s.operatingExpenses.toFixed(2)].join(','));
        lines.push([esc('STAFF PAYROLL'), '', '', s.payrollExpense.toFixed(2)].join(','));
        lines.push([esc('TOTAL DEDUCTIBLE OUTFLOW'), '', '', s.totalOutflow.toFixed(2)].join(','));
        return '\uFEFF' + lines.join('\n');
    }
    async exportAuditorPdf(params) {
        const r = await this.getAuditorReport(params);
        return (0, auditor_document_helper_1.buildAuditorPdfBuffer)(r);
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map