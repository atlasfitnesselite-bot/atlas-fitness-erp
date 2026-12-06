"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAuditorDocxBuffer = buildAuditorDocxBuffer;
exports.buildSalesDocxBuffer = buildSalesDocxBuffer;
exports.buildAuditorPdfBuffer = buildAuditorPdfBuffer;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const pdfkit_1 = __importDefault(require("pdfkit"));
const docx_1 = require("docx");
const fmtNum = (val) => (Number(val) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});
const fmtMoney = (val, useRupeeSymbol = true) => `${useRupeeSymbol ? '₹' : 'Rs. '}${fmtNum(val)}`;
const fmtDate = (val) => {
    if (!val)
        return '-';
    const d = new Date(val);
    if (Number.isNaN(d.getTime()))
        return '-';
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};
function resolveDejaVuFonts() {
    try {
        const regular = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
        const bold = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');
        return {
            regular: fs.existsSync(regular) ? regular : undefined,
            bold: fs.existsSync(bold) ? bold : undefined,
        };
    }
    catch {
        const dirs = [
            path.join(process.cwd(), 'node_modules', 'dejavu-fonts-ttf', 'ttf'),
            path.join(process.cwd(), 'server', 'node_modules', 'dejavu-fonts-ttf', 'ttf'),
            path.join(__dirname, '..', '..', 'node_modules', 'dejavu-fonts-ttf', 'ttf'),
        ];
        for (const dir of dirs) {
            const reg = path.join(dir, 'DejaVuSans.ttf');
            const bld = path.join(dir, 'DejaVuSans-Bold.ttf');
            if (fs.existsSync(reg) && fs.existsSync(bld)) {
                return { regular: reg, bold: bld };
            }
        }
        return {};
    }
}
const TABLE_BORDERS = {
    top: { style: docx_1.BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    bottom: { style: docx_1.BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    left: { style: docx_1.BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    right: { style: docx_1.BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    insideHorizontal: { style: docx_1.BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
    insideVertical: { style: docx_1.BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
};
function makeStyledRow(cells, opts = {}) {
    const fontSize = opts.fontSize ?? 16;
    return new docx_1.TableRow({
        tableHeader: Boolean(opts.isHeader),
        children: cells.map((c) => new docx_1.TableCell({
            width: c.widthPct
                ? { size: c.widthPct, type: docx_1.WidthType.PERCENTAGE }
                : undefined,
            shading: opts.fill
                ? { type: docx_1.ShadingType.CLEAR, fill: opts.fill }
                : undefined,
            margins: { top: 65, bottom: 65, left: 85, right: 85 },
            children: [
                new docx_1.Paragraph({
                    alignment: c.align ?? docx_1.AlignmentType.LEFT,
                    spacing: { before: 0, after: 0 },
                    children: [
                        new docx_1.TextRun({
                            text: c.text,
                            bold: c.bold ?? opts.bold ?? opts.isHeader ?? false,
                            size: fontSize,
                            font: 'Calibri',
                            color: c.color ?? opts.defaultColor ?? '1E293B',
                        }),
                    ],
                }),
            ],
        })),
    });
}
function makeDocSectionTitle(title, subtitle) {
    const out = [
        new docx_1.Paragraph({
            spacing: { before: 220, after: subtitle ? 40 : 100 },
            children: [
                new docx_1.TextRun({
                    text: title,
                    bold: true,
                    size: 22,
                    font: 'Calibri',
                    color: 'B91C1C',
                }),
            ],
        }),
    ];
    if (subtitle) {
        out.push(new docx_1.Paragraph({
            spacing: { before: 0, after: 90 },
            children: [
                new docx_1.TextRun({
                    text: subtitle,
                    size: 17,
                    font: 'Calibri',
                    color: '64748B',
                }),
            ],
        }));
    }
    return out;
}
function buildLetterheadParagraphs(company, docTitle, periodLine) {
    return [
        new docx_1.Paragraph({
            alignment: docx_1.AlignmentType.CENTER,
            spacing: { before: 0, after: 40 },
            children: [
                new docx_1.TextRun({
                    text: (company.name || 'Atlas Fitness').toUpperCase(),
                    bold: true,
                    size: 32,
                    font: 'Calibri',
                    color: 'B91C1C',
                }),
            ],
        }),
        new docx_1.Paragraph({
            alignment: docx_1.AlignmentType.CENTER,
            spacing: { before: 0, after: 30 },
            children: [
                new docx_1.TextRun({
                    text: `${company.address || ''}${company.phone ? `  |  Ph: ${company.phone}` : ''}${company.email ? `  |  ${company.email}` : ''}`,
                    size: 17,
                    font: 'Calibri',
                    color: '475569',
                }),
            ],
        }),
        new docx_1.Paragraph({
            alignment: docx_1.AlignmentType.CENTER,
            spacing: { before: 0, after: 120 },
            children: [
                new docx_1.TextRun({
                    text: `GSTIN: ${company.gstin || 'Not Configured'}`,
                    bold: true,
                    size: 18,
                    font: 'Calibri',
                    color: '0F172A',
                }),
            ],
        }),
        new docx_1.Paragraph({
            alignment: docx_1.AlignmentType.CENTER,
            spacing: { before: 60, after: 40 },
            children: [
                new docx_1.TextRun({
                    text: docTitle,
                    bold: true,
                    size: 24,
                    font: 'Calibri',
                    color: '0F172A',
                }),
            ],
        }),
        new docx_1.Paragraph({
            alignment: docx_1.AlignmentType.CENTER,
            spacing: { before: 0, after: 180 },
            children: [
                new docx_1.TextRun({
                    text: periodLine,
                    size: 18,
                    font: 'Calibri',
                    color: '475569',
                }),
            ],
        }),
    ];
}
function buildDocHeaderFooter(companyName, docLabel) {
    return {
        headers: {
            default: new docx_1.Header({
                children: [
                    new docx_1.Paragraph({
                        alignment: docx_1.AlignmentType.RIGHT,
                        children: [
                            new docx_1.TextRun({
                                text: `${companyName} — ${docLabel}`,
                                size: 15,
                                color: '94A3B8',
                                font: 'Calibri',
                            }),
                        ],
                    }),
                ],
            }),
        },
        footers: {
            default: new docx_1.Footer({
                children: [
                    new docx_1.Paragraph({
                        alignment: docx_1.AlignmentType.RIGHT,
                        children: [
                            new docx_1.TextRun({
                                text: `Generated ${fmtDate(new Date())}   |   Page `,
                                size: 15,
                                color: '64748B',
                                font: 'Calibri',
                            }),
                            new docx_1.TextRun({
                                children: [docx_1.PageNumber.CURRENT],
                                size: 15,
                                color: '64748B',
                                font: 'Calibri',
                            }),
                        ],
                    }),
                ],
            }),
        },
    };
}
async function buildAuditorDocxBuffer(r) {
    const s = r.summary;
    const purposeTitle = r.period.purpose === 'GST'
        ? 'CA AUDITOR STATEMENT — MONTHLY GST FILING (GSTR-1 / GSTR-3B)'
        : r.period.purpose === 'IT'
            ? 'CA AUDITOR STATEMENT — ANNUAL INCOME TAX (IT) AUDIT & P&L'
            : 'CA AUDITOR & GST FINANCIAL REPORT';
    const periodStr = `${r.period.label} (${fmtDate(r.period.startDate)} to ${fmtDate(r.period.endDate)})  |  Generated: ${fmtDate(new Date())}`;
    const summaryRows = [
        makeStyledRow([
            { text: 'Particulars', widthPct: 48 },
            { text: 'Amount (INR)', align: docx_1.AlignmentType.RIGHT, widthPct: 22 },
            { text: 'Audit / Tax Notes', widthPct: 30 },
        ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 17 }),
        makeStyledRow([
            { text: 'Membership Gross Billing' },
            { text: fmtMoney(s.membershipBase), align: docx_1.AlignmentType.RIGHT },
            { text: `${r.invoiceLedger.length} Tax Invoices (PT Excluded)` },
        ]),
        makeStyledRow([
            { text: 'Less: Discounts Allowed' },
            { text: fmtMoney(s.membershipDiscount), align: docx_1.AlignmentType.RIGHT },
            { text: 'Trade / membership discounts' },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'Membership Net Taxable Value', bold: true },
            { text: fmtMoney(s.membershipTaxable), align: docx_1.AlignmentType.RIGHT, bold: true },
            { text: 'Excl. GST, PT & late fees' },
        ]),
        makeStyledRow([
            { text: 'Cafeteria & Merchandise Net Taxable Sales', bold: true },
            { text: fmtMoney(s.cafeTaxable), align: docx_1.AlignmentType.RIGHT, bold: true },
            { text: `${r.cafeLedger.length} POS Orders` },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'TOTAL TAXABLE REVENUE (EX-GST)', bold: true },
            { text: fmtMoney(s.totalTaxableRevenue), align: docx_1.AlignmentType.RIGHT, bold: true },
            { text: 'GSTR-1 Taxable Supply Total' },
        ], { fill: 'EFF6FF' }),
        makeStyledRow([
            { text: 'Output CGST Liability' },
            { text: fmtMoney(s.totalCgst), align: docx_1.AlignmentType.RIGHT },
            { text: 'Central GST' },
        ]),
        makeStyledRow([
            { text: 'Output SGST Liability' },
            { text: fmtMoney(s.totalSgst), align: docx_1.AlignmentType.RIGHT },
            { text: 'State GST' },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'Total Output GST (CGST + SGST)', bold: true },
            { text: fmtMoney(s.totalGstLiability), align: docx_1.AlignmentType.RIGHT, bold: true },
            { text: 'GSTR-3B Output Tax' },
        ]),
        makeStyledRow([
            { text: 'Late Fees Collected' },
            { text: fmtMoney(s.invLateFee), align: docx_1.AlignmentType.RIGHT },
            { text: 'Additional charges' },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'Total Gross Invoiced (Incl. GST)', bold: true },
            { text: fmtMoney(s.totalGrossInvoiced), align: docx_1.AlignmentType.RIGHT, bold: true },
            { text: 'Membership + Cafe Gross' },
        ]),
        makeStyledRow([
            { text: 'Total Actual Collections Received', bold: true, color: '15803D' },
            { text: fmtMoney(s.totalCollected), align: docx_1.AlignmentType.RIGHT, bold: true, color: '15803D' },
            { text: 'Bank / Cash / UPI receipts' },
        ], { fill: 'F0FDF4' }),
        makeStyledRow([
            { text: 'Accounts Receivable (Pending / Overdue Balance)', color: 'B45309' },
            { text: fmtMoney(s.totalReceivable), align: docx_1.AlignmentType.RIGHT, color: 'B45309' },
            { text: 'Outstanding dues' },
        ]),
        makeStyledRow([
            { text: 'Operating Expenses' },
            { text: fmtMoney(s.operatingExpenses), align: docx_1.AlignmentType.RIGHT },
            { text: `${r.expenseLedger.length} Expense Vouchers` },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'Staff Salaries & Payroll Outflow' },
            { text: fmtMoney(s.payrollExpense), align: docx_1.AlignmentType.RIGHT },
            { text: 'Salary slips issued' },
        ]),
        makeStyledRow([
            { text: 'NET ACCRUAL PROFIT (Taxable Revenue - Outflow)', bold: true },
            {
                text: fmtMoney(s.netAccrualProfit),
                align: docx_1.AlignmentType.RIGHT,
                bold: true,
                color: s.netAccrualProfit >= 0 ? '15803D' : 'B91C1C',
            },
            { text: 'For IT Computation (Excl. GST)' },
        ], { fill: 'FEF2F2' }),
        makeStyledRow([
            { text: 'NET CASH FLOW (Collections - Total Outflow)', bold: true },
            {
                text: fmtMoney(s.netCashFlow),
                align: docx_1.AlignmentType.RIGHT,
                bold: true,
                color: s.netCashFlow >= 0 ? '15803D' : 'B91C1C',
            },
            { text: 'Actual cash surplus / deficit' },
        ]),
    ];
    const b2bRows = [
        makeStyledRow([
            { text: 'Supply Classification', widthPct: 30 },
            { text: 'Invoice Count', align: docx_1.AlignmentType.RIGHT, widthPct: 14 },
            { text: 'Taxable Value', align: docx_1.AlignmentType.RIGHT, widthPct: 16 },
            { text: 'CGST', align: docx_1.AlignmentType.RIGHT, widthPct: 13 },
            { text: 'SGST', align: docx_1.AlignmentType.RIGHT, widthPct: 13 },
            { text: 'Total Incl. GST', align: docx_1.AlignmentType.RIGHT, widthPct: 14 },
        ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 16 }),
        makeStyledRow([
            { text: 'B2B Supplies (Registered with Member GSTIN)' },
            { text: String(r.gstBreakdown.b2b.count), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2b.taxable), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2b.cgst), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2b.sgst), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2b.total), align: docx_1.AlignmentType.RIGHT },
        ]),
        makeStyledRow([
            { text: 'B2C Supplies (Unregistered / Consumer)' },
            { text: String(r.gstBreakdown.b2c.count), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2c.taxable), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2c.cgst), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2c.sgst), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(r.gstBreakdown.b2c.total), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'TOTAL MEMBERSHIP SUPPLIES' },
            {
                text: String(r.gstBreakdown.b2b.count + r.gstBreakdown.b2c.count),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: fmtMoney(r.gstBreakdown.b2b.taxable + r.gstBreakdown.b2c.taxable),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: fmtMoney(r.gstBreakdown.b2b.cgst + r.gstBreakdown.b2c.cgst),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: fmtMoney(r.gstBreakdown.b2b.sgst + r.gstBreakdown.b2c.sgst),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: fmtMoney(r.gstBreakdown.b2b.total + r.gstBreakdown.b2c.total),
                align: docx_1.AlignmentType.RIGHT,
            },
        ], { fill: 'E2E8F0', bold: true }),
    ];
    const pmTotalCount = r.paymentModes.reduce((sum, pm) => sum + pm.count, 0);
    const pmTotalAmt = r.paymentModes.reduce((sum, pm) => sum + pm.amount, 0);
    const pmRows = [
        makeStyledRow([
            { text: 'Payment Mode', widthPct: 45 },
            { text: 'Transactions', align: docx_1.AlignmentType.RIGHT, widthPct: 25 },
            { text: 'Collected Amount (INR)', align: docx_1.AlignmentType.RIGHT, widthPct: 30 },
        ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 16 }),
        ...(r.paymentModes.length > 0
            ? r.paymentModes.map((pm, idx) => makeStyledRow([
                { text: pm.mode },
                { text: String(pm.count), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(pm.amount), align: docx_1.AlignmentType.RIGHT },
            ], { fill: idx % 2 === 1 ? 'F8FAFC' : undefined }))
            : [
                makeStyledRow([
                    { text: 'No collections recorded in selected period' },
                    { text: '0', align: docx_1.AlignmentType.RIGHT },
                    { text: fmtMoney(0), align: docx_1.AlignmentType.RIGHT },
                ]),
            ]),
        makeStyledRow([
            { text: 'TOTAL COLLECTIONS BY MODE' },
            { text: String(pmTotalCount), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(pmTotalAmt), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'E2E8F0', bold: true }),
    ];
    const monthlyChildren = [];
    if (r.monthlySummary.length > 0) {
        const monthlyRows = [
            makeStyledRow([
                { text: 'Month', widthPct: 12 },
                { text: 'Bills', align: docx_1.AlignmentType.RIGHT, widthPct: 7 },
                { text: 'Membership Taxable', align: docx_1.AlignmentType.RIGHT, widthPct: 14 },
                { text: 'Cafe Taxable', align: docx_1.AlignmentType.RIGHT, widthPct: 12 },
                { text: 'CGST', align: docx_1.AlignmentType.RIGHT, widthPct: 10 },
                { text: 'SGST', align: docx_1.AlignmentType.RIGHT, widthPct: 10 },
                { text: 'Gross Total', align: docx_1.AlignmentType.RIGHT, widthPct: 12 },
                { text: 'Collected', align: docx_1.AlignmentType.RIGHT, widthPct: 12 },
                { text: 'Outflow', align: docx_1.AlignmentType.RIGHT, widthPct: 11 },
            ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 }),
            ...r.monthlySummary.map((m, idx) => makeStyledRow([
                { text: m.label, bold: true },
                { text: String(m.invoiceCount + m.cafeCount), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(m.membershipTaxable), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(m.cafeTaxable), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(m.cgst), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(m.sgst), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(m.grossTotal), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(m.collected), align: docx_1.AlignmentType.RIGHT },
                { text: fmtMoney(m.outflow), align: docx_1.AlignmentType.RIGHT },
            ], { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 })),
            makeStyledRow([
                { text: 'TOTALS' },
                {
                    text: String(r.monthlySummary.reduce((a, b) => a + b.invoiceCount + b.cafeCount, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.membershipTaxable, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.cafeTaxable, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.cgst, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.sgst, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.grossTotal, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.collected, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.outflow, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
            ], { fill: 'E2E8F0', bold: true, fontSize: 15 }),
        ];
        monthlyChildren.push(...makeDocSectionTitle('SECTION C: MONTH-BY-MONTH GST & INCOME SUMMARY', 'Monthly breakdown for GSTR reconciliation & Annual IT return computation'), new docx_1.Table({
            width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: monthlyRows,
        }));
    }
    let invBaseSum = 0;
    let invTaxableSum = 0;
    let invCgstSum = 0;
    let invSgstSum = 0;
    let invTotalSum = 0;
    let invPaidSum = 0;
    let invDueSum = 0;
    const invRows = [
        makeStyledRow([
            { text: 'Invoice #', widthPct: 9 },
            { text: 'Date', widthPct: 8 },
            { text: 'Member ID', widthPct: 8 },
            { text: 'Member Name', widthPct: 12 },
            { text: 'Plan', widthPct: 10 },
            { text: 'Base', align: docx_1.AlignmentType.RIGHT, widthPct: 8 },
            { text: 'Taxable', align: docx_1.AlignmentType.RIGHT, widthPct: 8 },
            { text: 'CGST', align: docx_1.AlignmentType.RIGHT, widthPct: 6 },
            { text: 'SGST', align: docx_1.AlignmentType.RIGHT, widthPct: 6 },
            { text: 'Total', align: docx_1.AlignmentType.RIGHT, widthPct: 8 },
            { text: 'Paid', align: docx_1.AlignmentType.RIGHT, widthPct: 7 },
            { text: 'Due', align: docx_1.AlignmentType.RIGHT, widthPct: 5 },
            { text: 'Method', widthPct: 5 },
        ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 14 }),
        ...(r.invoiceLedger.length > 0
            ? r.invoiceLedger.map((inv, idx) => {
                invBaseSum += inv.base;
                invTaxableSum += inv.taxable;
                invCgstSum += inv.cgst;
                invSgstSum += inv.sgst;
                invTotalSum += inv.total;
                invPaidSum += inv.paid;
                invDueSum += inv.due;
                return makeStyledRow([
                    { text: inv.invoiceNumber },
                    { text: fmtDate(inv.paidDate || inv.invoiceDate) },
                    { text: inv.memberCode },
                    { text: `${inv.memberName}${inv.memberGstin ? `\n(${inv.memberGstin})` : ''}` },
                    { text: inv.planName },
                    { text: fmtNum(inv.base), align: docx_1.AlignmentType.RIGHT },
                    { text: fmtNum(inv.taxable), align: docx_1.AlignmentType.RIGHT },
                    { text: fmtNum(inv.cgst), align: docx_1.AlignmentType.RIGHT },
                    { text: fmtNum(inv.sgst), align: docx_1.AlignmentType.RIGHT },
                    { text: fmtNum(inv.total), align: docx_1.AlignmentType.RIGHT },
                    { text: fmtNum(inv.paid), align: docx_1.AlignmentType.RIGHT },
                    { text: fmtNum(inv.due), align: docx_1.AlignmentType.RIGHT },
                    { text: inv.paymentMethod || '-' },
                ], { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 14 });
            })
            : [
                makeStyledRow([
                    { text: 'No invoices found in this period' },
                    { text: '-' },
                    { text: '-' },
                    { text: '-' },
                    { text: '-' },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                    { text: '-' },
                ]),
            ]),
        makeStyledRow([
            { text: 'TOTALS' },
            { text: `${r.invoiceLedger.length} Bills` },
            { text: '' },
            { text: '' },
            { text: '' },
            { text: fmtNum(invBaseSum), align: docx_1.AlignmentType.RIGHT },
            { text: fmtNum(invTaxableSum), align: docx_1.AlignmentType.RIGHT },
            { text: fmtNum(invCgstSum), align: docx_1.AlignmentType.RIGHT },
            { text: fmtNum(invSgstSum), align: docx_1.AlignmentType.RIGHT },
            { text: fmtNum(invTotalSum), align: docx_1.AlignmentType.RIGHT },
            { text: fmtNum(invPaidSum), align: docx_1.AlignmentType.RIGHT },
            { text: fmtNum(invDueSum), align: docx_1.AlignmentType.RIGHT },
            { text: '' },
        ], { fill: 'E2E8F0', bold: true, fontSize: 14 }),
    ];
    const cafeSectionChildren = [];
    if (r.cafeLedger.length > 0) {
        const cafeRows = [
            makeStyledRow([
                { text: 'Order #', widthPct: 14 },
                { text: 'Date', widthPct: 12 },
                { text: 'Customer Name', widthPct: 22 },
                { text: 'Taxable', align: docx_1.AlignmentType.RIGHT, widthPct: 11 },
                { text: 'CGST', align: docx_1.AlignmentType.RIGHT, widthPct: 9 },
                { text: 'SGST', align: docx_1.AlignmentType.RIGHT, widthPct: 9 },
                { text: 'Total', align: docx_1.AlignmentType.RIGHT, widthPct: 11 },
                { text: 'Paid', align: docx_1.AlignmentType.RIGHT, widthPct: 12 },
            ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 }),
            ...r.cafeLedger.map((ord, idx) => makeStyledRow([
                { text: ord.orderNumber },
                { text: fmtDate(ord.date) },
                { text: ord.customerName },
                { text: fmtNum(ord.taxable), align: docx_1.AlignmentType.RIGHT },
                { text: fmtNum(ord.cgst), align: docx_1.AlignmentType.RIGHT },
                { text: fmtNum(ord.sgst), align: docx_1.AlignmentType.RIGHT },
                { text: fmtNum(ord.total), align: docx_1.AlignmentType.RIGHT },
                { text: `${fmtNum(ord.paid)} (${ord.paymentMethod})`, align: docx_1.AlignmentType.RIGHT },
            ], { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 })),
            makeStyledRow([
                { text: 'CAFE TOTALS' },
                { text: `${r.cafeLedger.length} Orders` },
                { text: '' },
                { text: fmtNum(s.cafeTaxable), align: docx_1.AlignmentType.RIGHT },
                {
                    text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.cgst, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.sgst, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.total, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
                {
                    text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.paid, 0)),
                    align: docx_1.AlignmentType.RIGHT,
                },
            ], { fill: 'E2E8F0', bold: true, fontSize: 15 }),
        ];
        cafeSectionChildren.push(...makeDocSectionTitle('SECTION F: CAFETERIA & MERCHANDISE LEDGER'), new docx_1.Table({
            width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: cafeRows,
        }));
    }
    const expenseRows = [
        makeStyledRow([
            { text: 'Date', widthPct: 16 },
            { text: 'Category / Head', widthPct: 24 },
            { text: 'Description', widthPct: 42 },
            { text: 'Amount (INR)', align: docx_1.AlignmentType.RIGHT, widthPct: 18 },
        ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 }),
        ...(r.expenseLedger.length > 0
            ? r.expenseLedger.map((exp, idx) => makeStyledRow([
                { text: fmtDate(exp.date) },
                { text: exp.category },
                { text: exp.description || '-' },
                { text: fmtNum(exp.amount), align: docx_1.AlignmentType.RIGHT },
            ], { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 }))
            : [
                makeStyledRow([
                    { text: '-' },
                    { text: 'No operating expenses recorded' },
                    { text: '-' },
                    { text: '0.00', align: docx_1.AlignmentType.RIGHT },
                ]),
            ]),
        makeStyledRow([
            { text: 'Operating Expenses Total' },
            { text: `${r.expenseLedger.length} Entries` },
            { text: '' },
            { text: fmtMoney(s.operatingExpenses), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'F1F5F9', bold: true, fontSize: 15 }),
        makeStyledRow([
            { text: 'Staff Payroll Total' },
            { text: 'Salaries' },
            { text: 'Net salary slips generated in period' },
            { text: fmtMoney(s.payrollExpense), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'F1F5F9', bold: true, fontSize: 15 }),
        makeStyledRow([
            { text: 'TOTAL DEDUCTIBLE OUTFLOW' },
            { text: '' },
            { text: 'Operating Expenses + Staff Payroll' },
            { text: fmtMoney(s.totalOutflow), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'E2E8F0', bold: true, fontSize: 15 }),
    ];
    const doc = new docx_1.Document({
        ...buildDocHeaderFooter(r.company.name, 'CA Auditor GST & IT Report'),
        sections: [
            {
                properties: {
                    page: {
                        size: { orientation: docx_1.PageOrientation.LANDSCAPE },
                        margin: { top: 550, bottom: 550, left: 600, right: 600 },
                    },
                },
                children: [
                    ...buildLetterheadParagraphs(r.company, purposeTitle, periodStr),
                    ...makeDocSectionTitle('SECTION A: EXECUTIVE PROFIT & LOSS & GST SUMMARY'),
                    new docx_1.Table({
                        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
                        borders: TABLE_BORDERS,
                        rows: summaryRows,
                    }),
                    ...makeDocSectionTitle('SECTION B: GST GSTR-1 SUPPLY SUMMARY (B2B vs B2C)'),
                    new docx_1.Table({
                        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
                        borders: TABLE_BORDERS,
                        rows: b2bRows,
                    }),
                    ...monthlyChildren,
                    ...makeDocSectionTitle('SECTION D: PAYMENT MODE RECONCILIATION'),
                    new docx_1.Table({
                        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
                        borders: TABLE_BORDERS,
                        rows: pmRows,
                    }),
                    ...makeDocSectionTitle('SECTION E: ITEMIZED TAX INVOICE LEDGER (DETAILED REVENUE REGISTER)', 'Includes Base, Taxable Value, CGST, SGST, Total, Paid, Due & Payment Method with TOTALS'),
                    new docx_1.Table({
                        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
                        borders: TABLE_BORDERS,
                        rows: invRows,
                    }),
                    ...cafeSectionChildren,
                    ...makeDocSectionTitle('SECTION G: OPERATING EXPENSES & PAYROLL SCHEDULE (FOR IT RETURN)'),
                    new docx_1.Table({
                        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
                        borders: TABLE_BORDERS,
                        rows: expenseRows,
                    }),
                    new docx_1.Paragraph({
                        spacing: { before: 320, after: 80 },
                        children: [
                            new docx_1.TextRun({
                                text: 'DECLARATION & AUDITOR VERIFICATION',
                                bold: true,
                                size: 19,
                                font: 'Calibri',
                                color: '0F172A',
                            }),
                        ],
                    }),
                    new docx_1.Paragraph({
                        spacing: { before: 0, after: 180 },
                        children: [
                            new docx_1.TextRun({
                                text: `Certified that the figures above are extracted from ${r.company.name} billing, cafeteria, expense, and payroll registers for the stated GST/IT period.`,
                                size: 17,
                                font: 'Calibri',
                                color: '475569',
                            }),
                        ],
                    }),
                    new docx_1.Paragraph({
                        spacing: { before: 120, after: 0 },
                        children: [
                            new docx_1.TextRun({
                                text: `For ${r.company.name} (Authorized Signatory): ________________________          Chartered Accountant / Auditor Seal & Signature: ________________________`,
                                size: 17,
                                bold: true,
                                font: 'Calibri',
                                color: '1E293B',
                            }),
                        ],
                    }),
                ],
            },
        ],
    });
    return Buffer.from(await docx_1.Packer.toBuffer(doc));
}
async function buildSalesDocxBuffer(r) {
    const periodStr = `Period: ${r.rangeInfo.label} (${r.rangeInfo.startDate} to ${r.rangeInfo.endDate})  |  Months Covered: ${r.rangeInfo.monthCount}`;
    const overviewRows = [
        makeStyledRow([
            { text: 'Metric', widthPct: 60 },
            { text: 'Value', align: docx_1.AlignmentType.RIGHT, widthPct: 40 },
        ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 17 }),
        makeStyledRow([
            { text: 'Total Collected Revenue', bold: true },
            { text: fmtMoney(r.totalRevenue), align: docx_1.AlignmentType.RIGHT, bold: true },
        ]),
        makeStyledRow([
            { text: 'Membership & PT Collections' },
            { text: fmtMoney(r.invoiceRevenue), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'Cafe & Merchandise Sales' },
            { text: fmtMoney(r.merchandiseSales), align: docx_1.AlignmentType.RIGHT },
        ]),
        makeStyledRow([
            { text: 'New Memberships' },
            { text: String(r.newMemberships), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'F8FAFC' }),
        makeStyledRow([
            { text: 'Operating Expenses + Payroll Outflow' },
            { text: fmtMoney(r.operatingExpenses + r.payrollExpense), align: docx_1.AlignmentType.RIGHT },
        ]),
        makeStyledRow([
            { text: 'Net Income', bold: true },
            { text: fmtMoney(r.netIncome), align: docx_1.AlignmentType.RIGHT, bold: true },
        ], { fill: 'F0FDF4' }),
    ];
    const monthlyRows = [
        makeStyledRow([
            { text: 'Month', widthPct: 16 },
            { text: 'Memberships', align: docx_1.AlignmentType.RIGHT, widthPct: 14 },
            { text: 'Personal Training', align: docx_1.AlignmentType.RIGHT, widthPct: 14 },
            { text: 'Other Bills', align: docx_1.AlignmentType.RIGHT, widthPct: 14 },
            { text: 'Cafe Sales', align: docx_1.AlignmentType.RIGHT, widthPct: 14 },
            { text: 'Bills', align: docx_1.AlignmentType.RIGHT, widthPct: 10 },
            { text: 'Total Revenue', align: docx_1.AlignmentType.RIGHT, widthPct: 18 },
        ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 16 }),
        ...r.monthlyBreakdown.map((m, idx) => makeStyledRow([
            { text: m.label, bold: true },
            { text: fmtMoney(m.membershipRevenue), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(m.ptRevenue), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(m.otherRevenue), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(m.cafeSales), align: docx_1.AlignmentType.RIGHT },
            { text: String(m.collectionCount), align: docx_1.AlignmentType.RIGHT },
            { text: fmtMoney(m.totalRevenue), align: docx_1.AlignmentType.RIGHT, bold: true },
        ], { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 })),
        makeStyledRow([
            { text: `TOTAL (${r.monthlyBreakdown.length} Months)` },
            {
                text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.membershipRevenue, 0)),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.ptRevenue, 0)),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.otherRevenue, 0)),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.cafeSales, 0)),
                align: docx_1.AlignmentType.RIGHT,
            },
            {
                text: String(r.monthlyBreakdown.reduce((a, b) => a + b.collectionCount, 0)),
                align: docx_1.AlignmentType.RIGHT,
            },
            { text: fmtMoney(r.totalRevenue), align: docx_1.AlignmentType.RIGHT },
        ], { fill: 'E2E8F0', bold: true, fontSize: 15 }),
    ];
    const ledgerChildren = [];
    if (r.ledgerRows && r.ledgerRows.length > 0) {
        const ledgerRows = [
            makeStyledRow([
                { text: 'Date', widthPct: 12 },
                { text: 'Invoice / Order #', widthPct: 17 },
                { text: 'Member ID', widthPct: 12 },
                { text: 'Member Name', widthPct: 20 },
                { text: 'Plan / Category', widthPct: 16 },
                { text: 'Method', widthPct: 10 },
                { text: 'Amount', align: docx_1.AlignmentType.RIGHT, widthPct: 13 },
            ], { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 }),
            ...r.ledgerRows.map((tx, idx) => makeStyledRow([
                { text: fmtDate(tx.date) },
                { text: tx.number },
                { text: tx.memberCode },
                { text: tx.memberName },
                { text: tx.category },
                { text: tx.paymentMethod },
                { text: fmtMoney(tx.amount), align: docx_1.AlignmentType.RIGHT },
            ], { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 })),
        ];
        ledgerChildren.push(...makeDocSectionTitle('SECTION 3: ITEMIZED COLLECTIONS REGISTER'), new docx_1.Table({
            width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: ledgerRows,
        }));
    }
    const doc = new docx_1.Document({
        ...buildDocHeaderFooter(r.company.name, 'Sales & Revenue Sheet'),
        sections: [
            {
                properties: {
                    page: {
                        size: { orientation: docx_1.PageOrientation.LANDSCAPE },
                        margin: { top: 550, bottom: 550, left: 600, right: 600 },
                    },
                },
                children: [
                    ...buildLetterheadParagraphs(r.company, 'SALES & REVENUE STATEMENT SHEET', periodStr),
                    ...makeDocSectionTitle('SECTION 1: REVENUE OVERVIEW'),
                    new docx_1.Table({
                        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
                        borders: TABLE_BORDERS,
                        rows: overviewRows,
                    }),
                    ...makeDocSectionTitle('SECTION 2: MONTH-BY-MONTH REVENUE BREAKDOWN'),
                    new docx_1.Table({
                        width: { size: 100, type: docx_1.WidthType.PERCENTAGE },
                        borders: TABLE_BORDERS,
                        rows: monthlyRows,
                    }),
                    ...ledgerChildren,
                ],
            },
        ],
    });
    return Buffer.from(await docx_1.Packer.toBuffer(doc));
}
function buildAuditorPdfBuffer(r) {
    const s = r.summary;
    const fonts = resolveDejaVuFonts();
    const hasUnicodeFont = Boolean(fonts.regular && fonts.bold);
    return new Promise((resolve, reject) => {
        try {
            const doc = new pdfkit_1.default({ margin: 30, layout: 'landscape', size: 'A4' });
            const chunks = [];
            doc.on('data', (c) => chunks.push(c));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.on('error', reject);
            if (fonts.regular && fonts.bold) {
                doc.registerFont('Regular', fonts.regular);
                doc.registerFont('Bold', fonts.bold);
            }
            const setFont = (bold = false) => doc.font(bold
                ? hasUnicodeFont
                    ? 'Bold'
                    : 'Helvetica-Bold'
                : hasUnicodeFont
                    ? 'Regular'
                    : 'Helvetica');
            const m = (val) => fmtMoney(val, hasUnicodeFont);
            const titleText = r.period.purpose === 'GST'
                ? 'CA AUDITOR STATEMENT — MONTHLY GST REPORT'
                : r.period.purpose === 'IT'
                    ? 'CA AUDITOR STATEMENT — YEARLY INCOME TAX (IT) AUDIT'
                    : 'CA AUDITOR & DETAILED REVENUE REPORT';
            setFont(true).fontSize(16).fillColor('#DC2626').text(r.company.name, { align: 'center' });
            setFont(false)
                .fontSize(8.5)
                .fillColor('#475569')
                .text(`${r.company.address}   |   ${r.company.phone}   |   GSTIN: ${r.company.gstin}`, { align: 'center' });
            doc.moveDown(0.3);
            setFont(true).fontSize(13).fillColor('#0F172A').text(titleText, { align: 'center' });
            setFont(false)
                .fontSize(8.5)
                .fillColor('#475569')
                .text(`Period: ${r.period.label} (${fmtDate(r.period.startDate)} to ${fmtDate(r.period.endDate)})   |   Generated on: ${fmtDate(new Date())}`, { align: 'center' });
            doc.moveDown(0.7);
            setFont(true).fontSize(10).fillColor('#0F172A').text('1. Executive P&L, Collections & GST Summary');
            doc.moveDown(0.25);
            setFont(false).fontSize(8.5).fillColor('#334155');
            doc.text(`Membership Taxable: ${m(s.membershipTaxable)}   |   Cafe Taxable: ${m(s.cafeTaxable)}   |   Total Taxable Revenue: ${m(s.totalTaxableRevenue)}`);
            doc.text(`Output CGST: ${m(s.totalCgst)}   |   Output SGST: ${m(s.totalSgst)}   |   Total Output GST: ${m(s.totalGstLiability)}   |   Gross Invoiced: ${m(s.totalGrossInvoiced)}`);
            doc.text(`Actual Collected: ${m(s.totalCollected)}   |   Pending/Due: ${m(s.totalReceivable)}   |   Operating Expenses: ${m(s.operatingExpenses)}   |   Payroll: ${m(s.payrollExpense)}   |   Net Profit (Ex-GST): ${m(s.netAccrualProfit)}`);
            doc.moveDown(0.45);
            doc.text(`GSTR-1 Supplies — B2B (With GSTIN): ${r.gstBreakdown.b2b.count} bills, Taxable ${m(r.gstBreakdown.b2b.taxable)}, GST ${m(r.gstBreakdown.b2b.cgst + r.gstBreakdown.b2b.sgst)}   |   B2C: ${r.gstBreakdown.b2c.count} bills, Taxable ${m(r.gstBreakdown.b2c.taxable)}, GST ${m(r.gstBreakdown.b2c.cgst + r.gstBreakdown.b2c.sgst)}`);
            if (r.paymentModes.length > 0) {
                doc.text(`Payment Modes — ${r.paymentModes.map((pm) => `${pm.mode}: ${pm.count} txns (${m(pm.amount)})`).join('   |   ')}`);
            }
            doc.moveDown(0.7);
            setFont(true).fontSize(10).fillColor('#0F172A').text('2. Detailed Invoice & GST Ledger');
            doc.moveDown(0.25);
            const drawInvoiceHeader = (yPos) => {
                doc.rect(30, yPos, 782, 18).fill('#0F172A');
                setFont(true).fillColor('#FFFFFF').fontSize(7.5);
                doc.text('Invoice #', 34, yPos + 5, { width: 64 });
                doc.text('Date', 99, yPos + 5, { width: 48 });
                doc.text('Member ID', 148, yPos + 5, { width: 46 });
                doc.text('Member Name', 195, yPos + 5, { width: 88 });
                doc.text('Plan', 284, yPos + 5, { width: 70 });
                doc.text('Base', 355, yPos + 5, { width: 52, align: 'right' });
                doc.text('Taxable', 409, yPos + 5, { width: 52, align: 'right' });
                doc.text('CGST', 463, yPos + 5, { width: 44, align: 'right' });
                doc.text('SGST', 509, yPos + 5, { width: 44, align: 'right' });
                doc.text('Total', 555, yPos + 5, { width: 54, align: 'right' });
                doc.text('Paid', 611, yPos + 5, { width: 54, align: 'right' });
                doc.text('Due', 667, yPos + 5, { width: 48, align: 'right' });
                doc.text('Method', 720, yPos + 5, { width: 90 });
            };
            let y = doc.y;
            drawInvoiceHeader(y);
            y += 22;
            let tBase = 0;
            let tTaxable = 0;
            let tCgst = 0;
            let tSgst = 0;
            let tTotal = 0;
            let tPaid = 0;
            let tDue = 0;
            setFont(false).fontSize(7.5).fillColor('#334155');
            for (const inv of r.invoiceLedger) {
                if (y > 540) {
                    doc.addPage({ layout: 'landscape', margin: 30 });
                    y = 35;
                    drawInvoiceHeader(y);
                    y += 22;
                    setFont(false).fontSize(7.5).fillColor('#334155');
                }
                tBase += inv.base;
                tTaxable += inv.taxable;
                tCgst += inv.cgst;
                tSgst += inv.sgst;
                tTotal += inv.total;
                tPaid += inv.paid;
                tDue += inv.due;
                doc.text(inv.invoiceNumber, 34, y, { width: 64 });
                doc.text(fmtDate(inv.paidDate || inv.invoiceDate), 99, y, { width: 48 });
                doc.text(inv.memberCode, 148, y, { width: 46 });
                doc.text(inv.memberName.slice(0, 18), 195, y, { width: 88 });
                doc.text(inv.planName.slice(0, 14), 284, y, { width: 70 });
                doc.text(fmtNum(inv.base), 355, y, { width: 52, align: 'right' });
                doc.text(fmtNum(inv.taxable), 409, y, { width: 52, align: 'right' });
                doc.text(fmtNum(inv.cgst), 463, y, { width: 44, align: 'right' });
                doc.text(fmtNum(inv.sgst), 509, y, { width: 44, align: 'right' });
                doc.text(fmtNum(inv.total), 555, y, { width: 54, align: 'right' });
                doc.text(fmtNum(inv.paid), 611, y, { width: 54, align: 'right' });
                doc.text(fmtNum(inv.due), 667, y, { width: 48, align: 'right' });
                doc.text(`${inv.paymentMethod || 'N/A'} (${inv.supplyType})`, 720, y, { width: 90 });
                y += 16;
            }
            if (y > 530) {
                doc.addPage({ layout: 'landscape', margin: 30 });
                y = 40;
            }
            doc.rect(30, y, 782, 18).fill('#E2E8F0');
            setFont(true).fontSize(7.5).fillColor('#0F172A');
            doc.text(`TOTALS (${r.invoiceLedger.length} Invoices)`, 34, y + 5, { width: 250 });
            doc.text(fmtNum(tBase), 355, y + 5, { width: 52, align: 'right' });
            doc.text(fmtNum(tTaxable), 409, y + 5, { width: 52, align: 'right' });
            doc.text(fmtNum(tCgst), 463, y + 5, { width: 44, align: 'right' });
            doc.text(fmtNum(tSgst), 509, y + 5, { width: 44, align: 'right' });
            doc.text(fmtNum(tTotal), 555, y + 5, { width: 54, align: 'right' });
            doc.text(fmtNum(tPaid), 611, y + 5, { width: 54, align: 'right' });
            doc.text(fmtNum(tDue), 667, y + 5, { width: 48, align: 'right' });
            y += 28;
            if (r.monthlySummary.length > 1) {
                if (y > 460) {
                    doc.addPage({ layout: 'landscape', margin: 30 });
                    y = 35;
                }
                setFont(true).fontSize(10).fillColor('#0F172A').text('3. Month-by-Month Tax & IT Summary', 30, y);
                y += 16;
                doc.rect(30, y, 782, 16).fill('#F1F5F9');
                setFont(true).fontSize(7.5).fillColor('#0F172A');
                doc.text('Month', 34, y + 4, { width: 90 });
                doc.text('Mem. Taxable', 140, y + 4, { width: 95, align: 'right' });
                doc.text('Cafe Taxable', 245, y + 4, { width: 95, align: 'right' });
                doc.text('CGST', 350, y + 4, { width: 75, align: 'right' });
                doc.text('SGST', 435, y + 4, { width: 75, align: 'right' });
                doc.text('Collected', 520, y + 4, { width: 95, align: 'right' });
                doc.text('Outflow', 625, y + 4, { width: 85, align: 'right' });
                doc.text('Net Profit', 720, y + 4, { width: 85, align: 'right' });
                y += 20;
                setFont(false).fontSize(7.5).fillColor('#334155');
                for (const ms of r.monthlySummary) {
                    if (y > 545) {
                        doc.addPage({ layout: 'landscape', margin: 30 });
                        y = 35;
                    }
                    doc.text(ms.label, 34, y, { width: 90 });
                    doc.text(fmtNum(ms.membershipTaxable), 140, y, { width: 95, align: 'right' });
                    doc.text(fmtNum(ms.cafeTaxable), 245, y, { width: 95, align: 'right' });
                    doc.text(fmtNum(ms.cgst), 350, y, { width: 75, align: 'right' });
                    doc.text(fmtNum(ms.sgst), 435, y, { width: 75, align: 'right' });
                    doc.text(fmtNum(ms.collected), 520, y, { width: 95, align: 'right' });
                    doc.text(fmtNum(ms.outflow), 625, y, { width: 85, align: 'right' });
                    doc.text(fmtNum(ms.netProfit), 720, y, { width: 85, align: 'right' });
                    y += 15;
                }
            }
            doc.end();
        }
        catch (err) {
            reject(err);
        }
    });
}
//# sourceMappingURL=auditor-document.helper.js.map