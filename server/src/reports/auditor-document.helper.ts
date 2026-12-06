import * as fs from 'fs';
import * as path from 'path';
import PDFDocument from 'pdfkit';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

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
    b2b: { count: number; taxable: number; cgst: number; sgst: number; total: number };
    b2c: { count: number; taxable: number; cgst: number; sgst: number; total: number };
  };
  paymentModes: Array<{ mode: string; count: number; amount: number }>;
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
  categories: Array<{ name: string; rawValue?: number; val: string; pct: string }>;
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

const fmtNum = (val: unknown): string =>
  (Number(val) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const fmtMoney = (val: unknown, useRupeeSymbol = true): string =>
  `${useRupeeSymbol ? '₹' : 'Rs. '}${fmtNum(val)}`;

const fmtDate = (val: Date | string | null | undefined): string => {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

function resolveDejaVuFonts(): { regular?: string; bold?: string } {
  try {
    const regular = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
    const bold = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');
    return {
      regular: fs.existsSync(regular) ? regular : undefined,
      bold: fs.existsSync(bold) ? bold : undefined,
    };
  } catch {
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
  top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'E2E8F0' },
};

type CellDef = {
  text: string;
  align?: (typeof AlignmentType)[keyof typeof AlignmentType];
  bold?: boolean;
  color?: string;
  widthPct?: number;
};

function makeStyledRow(
  cells: CellDef[],
  opts: {
    fill?: string;
    isHeader?: boolean;
    fontSize?: number;
    defaultColor?: string;
    bold?: boolean;
  } = {},
): TableRow {
  const fontSize = opts.fontSize ?? 16; // half-points: 16 = 8pt
  return new TableRow({
    tableHeader: Boolean(opts.isHeader),
    children: cells.map(
      (c) =>
        new TableCell({
          width: c.widthPct
            ? { size: c.widthPct, type: WidthType.PERCENTAGE }
            : undefined,
          shading: opts.fill
            ? { type: ShadingType.CLEAR, fill: opts.fill }
            : undefined,
          margins: { top: 65, bottom: 65, left: 85, right: 85 },
          children: [
            new Paragraph({
              alignment: c.align ?? AlignmentType.LEFT,
              spacing: { before: 0, after: 0 },
              children: [
                new TextRun({
                  text: c.text,
                  bold: c.bold ?? opts.bold ?? opts.isHeader ?? false,
                  size: fontSize,
                  font: 'Calibri',
                  color: c.color ?? opts.defaultColor ?? '1E293B',
                }),
              ],
            }),
          ],
        }),
    ),
  });
}

function makeDocSectionTitle(title: string, subtitle?: string): Paragraph[] {
  const out = [
    new Paragraph({
      spacing: { before: 220, after: subtitle ? 40 : 100 },
      children: [
        new TextRun({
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
    out.push(
      new Paragraph({
        spacing: { before: 0, after: 90 },
        children: [
          new TextRun({
            text: subtitle,
            size: 17,
            font: 'Calibri',
            color: '64748B',
          }),
        ],
      }),
    );
  }
  return out;
}

function buildLetterheadParagraphs(
  company: { name: string; gstin: string; address: string; phone: string; email: string },
  docTitle: string,
  periodLine: string,
): Paragraph[] {
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 40 },
      children: [
        new TextRun({
          text: (company.name || 'Atlas Fitness').toUpperCase(),
          bold: true,
          size: 32,
          font: 'Calibri',
          color: 'B91C1C',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 30 },
      children: [
        new TextRun({
          text: `${company.address || ''}${company.phone ? `  |  Ph: ${company.phone}` : ''}${company.email ? `  |  ${company.email}` : ''}`,
          size: 17,
          font: 'Calibri',
          color: '475569',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 120 },
      children: [
        new TextRun({
          text: `GSTIN: ${company.gstin || 'Not Configured'}`,
          bold: true,
          size: 18,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60, after: 40 },
      children: [
        new TextRun({
          text: docTitle,
          bold: true,
          size: 24,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 180 },
      children: [
        new TextRun({
          text: periodLine,
          size: 18,
          font: 'Calibri',
          color: '475569',
        }),
      ],
    }),
  ];
}

function buildDocHeaderFooter(companyName: string, docLabel: string) {
  return {
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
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
      default: new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: `Generated ${fmtDate(new Date())}   |   Page `,
                size: 15,
                color: '64748B',
                font: 'Calibri',
              }),
              new TextRun({
                children: [PageNumber.CURRENT],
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

/**
 * Generates an editable Microsoft Word (.docx) CA Auditor document for
 * Monthly GST Filing (GSTR-1/GSTR-3B) or Yearly Income Tax (IT) Audit.
 */
export async function buildAuditorDocxBuffer(r: AuditorReportData): Promise<Buffer> {
  const s = r.summary;
  const purposeTitle =
    r.period.purpose === 'GST'
      ? 'CA AUDITOR STATEMENT — MONTHLY GST FILING (GSTR-1 / GSTR-3B)'
      : r.period.purpose === 'IT'
        ? 'CA AUDITOR STATEMENT — ANNUAL INCOME TAX (IT) AUDIT & P&L'
        : 'CA AUDITOR & GST FINANCIAL REPORT';

  const periodStr = `${r.period.label} (${fmtDate(r.period.startDate)} to ${fmtDate(r.period.endDate)})  |  Generated: ${fmtDate(new Date())}`;

  const summaryRows: TableRow[] = [
    makeStyledRow(
      [
        { text: 'Particulars', widthPct: 48 },
        { text: 'Amount (INR)', align: AlignmentType.RIGHT, widthPct: 22 },
        { text: 'Audit / Tax Notes', widthPct: 30 },
      ],
      { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 17 },
    ),
    makeStyledRow([
      { text: 'Membership Gross Billing' },
      { text: fmtMoney(s.membershipBase), align: AlignmentType.RIGHT },
      { text: `${r.invoiceLedger.length} Tax Invoices (PT Excluded)` },
    ]),
    makeStyledRow(
      [
        { text: 'Less: Discounts Allowed' },
        { text: fmtMoney(s.membershipDiscount), align: AlignmentType.RIGHT },
        { text: 'Trade / membership discounts' },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow([
      { text: 'Membership Net Taxable Value', bold: true },
      { text: fmtMoney(s.membershipTaxable), align: AlignmentType.RIGHT, bold: true },
      { text: 'Excl. GST, PT & late fees' },
    ]),
    makeStyledRow(
      [
        { text: 'Cafeteria & Merchandise Net Taxable Sales', bold: true },
        { text: fmtMoney(s.cafeTaxable), align: AlignmentType.RIGHT, bold: true },
        { text: `${r.cafeLedger.length} POS Orders` },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow(
      [
        { text: 'TOTAL TAXABLE REVENUE (EX-GST)', bold: true },
        { text: fmtMoney(s.totalTaxableRevenue), align: AlignmentType.RIGHT, bold: true },
        { text: 'GSTR-1 Taxable Supply Total' },
      ],
      { fill: 'EFF6FF' },
    ),
    makeStyledRow([
      { text: 'Output CGST Liability' },
      { text: fmtMoney(s.totalCgst), align: AlignmentType.RIGHT },
      { text: 'Central GST' },
    ]),
    makeStyledRow(
      [
        { text: 'Output SGST Liability' },
        { text: fmtMoney(s.totalSgst), align: AlignmentType.RIGHT },
        { text: 'State GST' },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow([
      { text: 'Total Output GST (CGST + SGST)', bold: true },
      { text: fmtMoney(s.totalGstLiability), align: AlignmentType.RIGHT, bold: true },
      { text: 'GSTR-3B Output Tax' },
    ]),
    makeStyledRow(
      [
        { text: 'Late Fees Collected' },
        { text: fmtMoney(s.invLateFee), align: AlignmentType.RIGHT },
        { text: 'Additional charges' },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow([
      { text: 'Total Gross Invoiced (Incl. GST)', bold: true },
      { text: fmtMoney(s.totalGrossInvoiced), align: AlignmentType.RIGHT, bold: true },
      { text: 'Membership + Cafe Gross' },
    ]),
    makeStyledRow(
      [
        { text: 'Total Actual Collections Received', bold: true, color: '15803D' },
        { text: fmtMoney(s.totalCollected), align: AlignmentType.RIGHT, bold: true, color: '15803D' },
        { text: 'Bank / Cash / UPI receipts' },
      ],
      { fill: 'F0FDF4' },
    ),
    makeStyledRow([
      { text: 'Accounts Receivable (Pending / Overdue Balance)', color: 'B45309' },
      { text: fmtMoney(s.totalReceivable), align: AlignmentType.RIGHT, color: 'B45309' },
      { text: 'Outstanding dues' },
    ]),
    makeStyledRow(
      [
        { text: 'Operating Expenses' },
        { text: fmtMoney(s.operatingExpenses), align: AlignmentType.RIGHT },
        { text: `${r.expenseLedger.length} Expense Vouchers` },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow([
      { text: 'Staff Salaries & Payroll Outflow' },
      { text: fmtMoney(s.payrollExpense), align: AlignmentType.RIGHT },
      { text: 'Salary slips issued' },
    ]),
    makeStyledRow(
      [
        { text: 'NET ACCRUAL PROFIT (Taxable Revenue - Outflow)', bold: true },
        {
          text: fmtMoney(s.netAccrualProfit),
          align: AlignmentType.RIGHT,
          bold: true,
          color: s.netAccrualProfit >= 0 ? '15803D' : 'B91C1C',
        },
        { text: 'For IT Computation (Excl. GST)' },
      ],
      { fill: 'FEF2F2' },
    ),
    makeStyledRow([
      { text: 'NET CASH FLOW (Collections - Total Outflow)', bold: true },
      {
        text: fmtMoney(s.netCashFlow),
        align: AlignmentType.RIGHT,
        bold: true,
        color: s.netCashFlow >= 0 ? '15803D' : 'B91C1C',
      },
      { text: 'Actual cash surplus / deficit' },
    ]),
  ];

  const b2bRows: TableRow[] = [
    makeStyledRow(
      [
        { text: 'Supply Classification', widthPct: 30 },
        { text: 'Invoice Count', align: AlignmentType.RIGHT, widthPct: 14 },
        { text: 'Taxable Value', align: AlignmentType.RIGHT, widthPct: 16 },
        { text: 'CGST', align: AlignmentType.RIGHT, widthPct: 13 },
        { text: 'SGST', align: AlignmentType.RIGHT, widthPct: 13 },
        { text: 'Total Incl. GST', align: AlignmentType.RIGHT, widthPct: 14 },
      ],
      { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 16 },
    ),
    makeStyledRow([
      { text: 'B2B Supplies (Registered with Member GSTIN)' },
      { text: String(r.gstBreakdown.b2b.count), align: AlignmentType.RIGHT },
      { text: fmtMoney(r.gstBreakdown.b2b.taxable), align: AlignmentType.RIGHT },
      { text: fmtMoney(r.gstBreakdown.b2b.cgst), align: AlignmentType.RIGHT },
      { text: fmtMoney(r.gstBreakdown.b2b.sgst), align: AlignmentType.RIGHT },
      { text: fmtMoney(r.gstBreakdown.b2b.total), align: AlignmentType.RIGHT },
    ]),
    makeStyledRow(
      [
        { text: 'B2C Supplies (Unregistered / Consumer)' },
        { text: String(r.gstBreakdown.b2c.count), align: AlignmentType.RIGHT },
        { text: fmtMoney(r.gstBreakdown.b2c.taxable), align: AlignmentType.RIGHT },
        { text: fmtMoney(r.gstBreakdown.b2c.cgst), align: AlignmentType.RIGHT },
        { text: fmtMoney(r.gstBreakdown.b2c.sgst), align: AlignmentType.RIGHT },
        { text: fmtMoney(r.gstBreakdown.b2c.total), align: AlignmentType.RIGHT },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow(
      [
        { text: 'TOTAL MEMBERSHIP SUPPLIES' },
        {
          text: String(r.gstBreakdown.b2b.count + r.gstBreakdown.b2c.count),
          align: AlignmentType.RIGHT,
        },
        {
          text: fmtMoney(r.gstBreakdown.b2b.taxable + r.gstBreakdown.b2c.taxable),
          align: AlignmentType.RIGHT,
        },
        {
          text: fmtMoney(r.gstBreakdown.b2b.cgst + r.gstBreakdown.b2c.cgst),
          align: AlignmentType.RIGHT,
        },
        {
          text: fmtMoney(r.gstBreakdown.b2b.sgst + r.gstBreakdown.b2c.sgst),
          align: AlignmentType.RIGHT,
        },
        {
          text: fmtMoney(r.gstBreakdown.b2b.total + r.gstBreakdown.b2c.total),
          align: AlignmentType.RIGHT,
        },
      ],
      { fill: 'E2E8F0', bold: true },
    ),
  ];

  const pmTotalCount = r.paymentModes.reduce((sum, pm) => sum + pm.count, 0);
  const pmTotalAmt = r.paymentModes.reduce((sum, pm) => sum + pm.amount, 0);
  const pmRows: TableRow[] = [
    makeStyledRow(
      [
        { text: 'Payment Mode', widthPct: 45 },
        { text: 'Transactions', align: AlignmentType.RIGHT, widthPct: 25 },
        { text: 'Collected Amount (INR)', align: AlignmentType.RIGHT, widthPct: 30 },
      ],
      { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 16 },
    ),
    ...(r.paymentModes.length > 0
      ? r.paymentModes.map((pm, idx) =>
          makeStyledRow(
            [
              { text: pm.mode },
              { text: String(pm.count), align: AlignmentType.RIGHT },
              { text: fmtMoney(pm.amount), align: AlignmentType.RIGHT },
            ],
            { fill: idx % 2 === 1 ? 'F8FAFC' : undefined },
          ),
        )
      : [
          makeStyledRow([
            { text: 'No collections recorded in selected period' },
            { text: '0', align: AlignmentType.RIGHT },
            { text: fmtMoney(0), align: AlignmentType.RIGHT },
          ]),
        ]),
    makeStyledRow(
      [
        { text: 'TOTAL COLLECTIONS BY MODE' },
        { text: String(pmTotalCount), align: AlignmentType.RIGHT },
        { text: fmtMoney(pmTotalAmt), align: AlignmentType.RIGHT },
      ],
      { fill: 'E2E8F0', bold: true },
    ),
  ];

  const monthlyChildren: (Paragraph | Table)[] = [];
  if (r.monthlySummary.length > 0) {
    const monthlyRows: TableRow[] = [
      makeStyledRow(
        [
          { text: 'Month', widthPct: 12 },
          { text: 'Bills', align: AlignmentType.RIGHT, widthPct: 7 },
          { text: 'Membership Taxable', align: AlignmentType.RIGHT, widthPct: 14 },
          { text: 'Cafe Taxable', align: AlignmentType.RIGHT, widthPct: 12 },
          { text: 'CGST', align: AlignmentType.RIGHT, widthPct: 10 },
          { text: 'SGST', align: AlignmentType.RIGHT, widthPct: 10 },
          { text: 'Gross Total', align: AlignmentType.RIGHT, widthPct: 12 },
          { text: 'Collected', align: AlignmentType.RIGHT, widthPct: 12 },
          { text: 'Outflow', align: AlignmentType.RIGHT, widthPct: 11 },
        ],
        { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 },
      ),
      ...r.monthlySummary.map((m, idx) =>
        makeStyledRow(
          [
            { text: m.label, bold: true },
            { text: String(m.invoiceCount + m.cafeCount), align: AlignmentType.RIGHT },
            { text: fmtMoney(m.membershipTaxable), align: AlignmentType.RIGHT },
            { text: fmtMoney(m.cafeTaxable), align: AlignmentType.RIGHT },
            { text: fmtMoney(m.cgst), align: AlignmentType.RIGHT },
            { text: fmtMoney(m.sgst), align: AlignmentType.RIGHT },
            { text: fmtMoney(m.grossTotal), align: AlignmentType.RIGHT },
            { text: fmtMoney(m.collected), align: AlignmentType.RIGHT },
            { text: fmtMoney(m.outflow), align: AlignmentType.RIGHT },
          ],
          { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 },
        ),
      ),
      makeStyledRow(
        [
          { text: 'TOTALS' },
          {
            text: String(
              r.monthlySummary.reduce((a, b) => a + b.invoiceCount + b.cafeCount, 0),
            ),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.membershipTaxable, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.cafeTaxable, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.cgst, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.sgst, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.grossTotal, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.collected, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtMoney(r.monthlySummary.reduce((a, b) => a + b.outflow, 0)),
            align: AlignmentType.RIGHT,
          },
        ],
        { fill: 'E2E8F0', bold: true, fontSize: 15 },
      ),
    ];

    monthlyChildren.push(
      ...makeDocSectionTitle(
        'SECTION C: MONTH-BY-MONTH GST & INCOME SUMMARY',
        'Monthly breakdown for GSTR reconciliation & Annual IT return computation',
      ),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: monthlyRows,
      }),
    );
  }

  let invBaseSum = 0;
  let invTaxableSum = 0;
  let invCgstSum = 0;
  let invSgstSum = 0;
  let invTotalSum = 0;
  let invPaidSum = 0;
  let invDueSum = 0;

  const invRows: TableRow[] = [
    makeStyledRow(
      [
        { text: 'Invoice #', widthPct: 9 },
        { text: 'Date', widthPct: 8 },
        { text: 'Member ID', widthPct: 8 },
        { text: 'Member Name', widthPct: 12 },
        { text: 'Plan', widthPct: 10 },
        { text: 'Base', align: AlignmentType.RIGHT, widthPct: 8 },
        { text: 'Taxable', align: AlignmentType.RIGHT, widthPct: 8 },
        { text: 'CGST', align: AlignmentType.RIGHT, widthPct: 6 },
        { text: 'SGST', align: AlignmentType.RIGHT, widthPct: 6 },
        { text: 'Total', align: AlignmentType.RIGHT, widthPct: 8 },
        { text: 'Paid', align: AlignmentType.RIGHT, widthPct: 7 },
        { text: 'Due', align: AlignmentType.RIGHT, widthPct: 5 },
        { text: 'Method', widthPct: 5 },
      ],
      { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 14 },
    ),
    ...(r.invoiceLedger.length > 0
      ? r.invoiceLedger.map((inv, idx) => {
          invBaseSum += inv.base;
          invTaxableSum += inv.taxable;
          invCgstSum += inv.cgst;
          invSgstSum += inv.sgst;
          invTotalSum += inv.total;
          invPaidSum += inv.paid;
          invDueSum += inv.due;
          return makeStyledRow(
            [
              { text: inv.invoiceNumber },
              { text: fmtDate(inv.paidDate || inv.invoiceDate) },
              { text: inv.memberCode },
              { text: `${inv.memberName}${inv.memberGstin ? `\n(${inv.memberGstin})` : ''}` },
              { text: inv.planName },
              { text: fmtNum(inv.base), align: AlignmentType.RIGHT },
              { text: fmtNum(inv.taxable), align: AlignmentType.RIGHT },
              { text: fmtNum(inv.cgst), align: AlignmentType.RIGHT },
              { text: fmtNum(inv.sgst), align: AlignmentType.RIGHT },
              { text: fmtNum(inv.total), align: AlignmentType.RIGHT },
              { text: fmtNum(inv.paid), align: AlignmentType.RIGHT },
              { text: fmtNum(inv.due), align: AlignmentType.RIGHT },
              { text: inv.paymentMethod || '-' },
            ],
            { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 14 },
          );
        })
      : [
          makeStyledRow([
            { text: 'No invoices found in this period' },
            { text: '-' },
            { text: '-' },
            { text: '-' },
            { text: '-' },
            { text: '0.00', align: AlignmentType.RIGHT },
            { text: '0.00', align: AlignmentType.RIGHT },
            { text: '0.00', align: AlignmentType.RIGHT },
            { text: '0.00', align: AlignmentType.RIGHT },
            { text: '0.00', align: AlignmentType.RIGHT },
            { text: '0.00', align: AlignmentType.RIGHT },
            { text: '0.00', align: AlignmentType.RIGHT },
            { text: '-' },
          ]),
        ]),
    makeStyledRow(
      [
        { text: 'TOTALS' },
        { text: `${r.invoiceLedger.length} Bills` },
        { text: '' },
        { text: '' },
        { text: '' },
        { text: fmtNum(invBaseSum), align: AlignmentType.RIGHT },
        { text: fmtNum(invTaxableSum), align: AlignmentType.RIGHT },
        { text: fmtNum(invCgstSum), align: AlignmentType.RIGHT },
        { text: fmtNum(invSgstSum), align: AlignmentType.RIGHT },
        { text: fmtNum(invTotalSum), align: AlignmentType.RIGHT },
        { text: fmtNum(invPaidSum), align: AlignmentType.RIGHT },
        { text: fmtNum(invDueSum), align: AlignmentType.RIGHT },
        { text: '' },
      ],
      { fill: 'E2E8F0', bold: true, fontSize: 14 },
    ),
  ];

  const cafeSectionChildren: (Paragraph | Table)[] = [];
  if (r.cafeLedger.length > 0) {
    const cafeRows: TableRow[] = [
      makeStyledRow(
        [
          { text: 'Order #', widthPct: 14 },
          { text: 'Date', widthPct: 12 },
          { text: 'Customer Name', widthPct: 22 },
          { text: 'Taxable', align: AlignmentType.RIGHT, widthPct: 11 },
          { text: 'CGST', align: AlignmentType.RIGHT, widthPct: 9 },
          { text: 'SGST', align: AlignmentType.RIGHT, widthPct: 9 },
          { text: 'Total', align: AlignmentType.RIGHT, widthPct: 11 },
          { text: 'Paid', align: AlignmentType.RIGHT, widthPct: 12 },
        ],
        { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 },
      ),
      ...r.cafeLedger.map((ord, idx) =>
        makeStyledRow(
          [
            { text: ord.orderNumber },
            { text: fmtDate(ord.date) },
            { text: ord.customerName },
            { text: fmtNum(ord.taxable), align: AlignmentType.RIGHT },
            { text: fmtNum(ord.cgst), align: AlignmentType.RIGHT },
            { text: fmtNum(ord.sgst), align: AlignmentType.RIGHT },
            { text: fmtNum(ord.total), align: AlignmentType.RIGHT },
            { text: `${fmtNum(ord.paid)} (${ord.paymentMethod})`, align: AlignmentType.RIGHT },
          ],
          { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 },
        ),
      ),
      makeStyledRow(
        [
          { text: 'CAFE TOTALS' },
          { text: `${r.cafeLedger.length} Orders` },
          { text: '' },
          { text: fmtNum(s.cafeTaxable), align: AlignmentType.RIGHT },
          {
            text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.cgst, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.sgst, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.total, 0)),
            align: AlignmentType.RIGHT,
          },
          {
            text: fmtNum(r.cafeLedger.reduce((a, b) => a + b.paid, 0)),
            align: AlignmentType.RIGHT,
          },
        ],
        { fill: 'E2E8F0', bold: true, fontSize: 15 },
      ),
    ];

    cafeSectionChildren.push(
      ...makeDocSectionTitle('SECTION F: CAFETERIA & MERCHANDISE LEDGER'),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: cafeRows,
      }),
    );
  }

  const expenseRows: TableRow[] = [
    makeStyledRow(
      [
        { text: 'Date', widthPct: 16 },
        { text: 'Category / Head', widthPct: 24 },
        { text: 'Description', widthPct: 42 },
        { text: 'Amount (INR)', align: AlignmentType.RIGHT, widthPct: 18 },
      ],
      { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 },
    ),
    ...(r.expenseLedger.length > 0
      ? r.expenseLedger.map((exp, idx) =>
          makeStyledRow(
            [
              { text: fmtDate(exp.date) },
              { text: exp.category },
              { text: exp.description || '-' },
              { text: fmtNum(exp.amount), align: AlignmentType.RIGHT },
            ],
            { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 },
          ),
        )
      : [
          makeStyledRow([
            { text: '-' },
            { text: 'No operating expenses recorded' },
            { text: '-' },
            { text: '0.00', align: AlignmentType.RIGHT },
          ]),
        ]),
    makeStyledRow(
      [
        { text: 'Operating Expenses Total' },
        { text: `${r.expenseLedger.length} Entries` },
        { text: '' },
        { text: fmtMoney(s.operatingExpenses), align: AlignmentType.RIGHT },
      ],
      { fill: 'F1F5F9', bold: true, fontSize: 15 },
    ),
    makeStyledRow(
      [
        { text: 'Staff Payroll Total' },
        { text: 'Salaries' },
        { text: 'Net salary slips generated in period' },
        { text: fmtMoney(s.payrollExpense), align: AlignmentType.RIGHT },
      ],
      { fill: 'F1F5F9', bold: true, fontSize: 15 },
    ),
    makeStyledRow(
      [
        { text: 'TOTAL DEDUCTIBLE OUTFLOW' },
        { text: '' },
        { text: 'Operating Expenses + Staff Payroll' },
        { text: fmtMoney(s.totalOutflow), align: AlignmentType.RIGHT },
      ],
      { fill: 'E2E8F0', bold: true, fontSize: 15 },
    ),
  ];

  const doc = new Document({
    ...buildDocHeaderFooter(r.company.name, 'CA Auditor GST & IT Report'),
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 550, bottom: 550, left: 600, right: 600 },
          },
        },
        children: [
          ...buildLetterheadParagraphs(r.company, purposeTitle, periodStr),
          ...makeDocSectionTitle('SECTION A: EXECUTIVE PROFIT & LOSS & GST SUMMARY'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: summaryRows,
          }),
          ...makeDocSectionTitle('SECTION B: GST GSTR-1 SUPPLY SUMMARY (B2B vs B2C)'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: b2bRows,
          }),
          ...monthlyChildren,
          ...makeDocSectionTitle('SECTION D: PAYMENT MODE RECONCILIATION'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: pmRows,
          }),
          ...makeDocSectionTitle(
            'SECTION E: ITEMIZED TAX INVOICE LEDGER (DETAILED REVENUE REGISTER)',
            'Includes Base, Taxable Value, CGST, SGST, Total, Paid, Due & Payment Method with TOTALS',
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: invRows,
          }),
          ...cafeSectionChildren,
          ...makeDocSectionTitle(
            'SECTION G: OPERATING EXPENSES & PAYROLL SCHEDULE (FOR IT RETURN)',
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: expenseRows,
          }),
          new Paragraph({
            spacing: { before: 320, after: 80 },
            children: [
              new TextRun({
                text: 'DECLARATION & AUDITOR VERIFICATION',
                bold: true,
                size: 19,
                font: 'Calibri',
                color: '0F172A',
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 0, after: 180 },
            children: [
              new TextRun({
                text: `Certified that the figures above are extracted from ${r.company.name} billing, cafeteria, expense, and payroll registers for the stated GST/IT period.`,
                size: 17,
                font: 'Calibri',
                color: '475569',
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 120, after: 0 },
            children: [
              new TextRun({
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

  return Buffer.from(await Packer.toBuffer(doc));
}

/**
 * Generates a Word (.docx) Sales & Revenue Sheet matching the Sales Report view.
 */
export async function buildSalesDocxBuffer(r: SalesDocData): Promise<Buffer> {
  const periodStr = `Period: ${r.rangeInfo.label} (${r.rangeInfo.startDate} to ${r.rangeInfo.endDate})  |  Months Covered: ${r.rangeInfo.monthCount}`;

  const overviewRows: TableRow[] = [
    makeStyledRow(
      [
        { text: 'Metric', widthPct: 60 },
        { text: 'Value', align: AlignmentType.RIGHT, widthPct: 40 },
      ],
      { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 17 },
    ),
    makeStyledRow([
      { text: 'Total Collected Revenue', bold: true },
      { text: fmtMoney(r.totalRevenue), align: AlignmentType.RIGHT, bold: true },
    ]),
    makeStyledRow(
      [
        { text: 'Membership & PT Collections' },
        { text: fmtMoney(r.invoiceRevenue), align: AlignmentType.RIGHT },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow([
      { text: 'Cafe & Merchandise Sales' },
      { text: fmtMoney(r.merchandiseSales), align: AlignmentType.RIGHT },
    ]),
    makeStyledRow(
      [
        { text: 'New Memberships' },
        { text: String(r.newMemberships), align: AlignmentType.RIGHT },
      ],
      { fill: 'F8FAFC' },
    ),
    makeStyledRow([
      { text: 'Operating Expenses + Payroll Outflow' },
      { text: fmtMoney(r.operatingExpenses + r.payrollExpense), align: AlignmentType.RIGHT },
    ]),
    makeStyledRow(
      [
        { text: 'Net Income', bold: true },
        { text: fmtMoney(r.netIncome), align: AlignmentType.RIGHT, bold: true },
      ],
      { fill: 'F0FDF4' },
    ),
  ];

  const monthlyRows: TableRow[] = [
    makeStyledRow(
      [
        { text: 'Month', widthPct: 16 },
        { text: 'Memberships', align: AlignmentType.RIGHT, widthPct: 14 },
        { text: 'Personal Training', align: AlignmentType.RIGHT, widthPct: 14 },
        { text: 'Other Bills', align: AlignmentType.RIGHT, widthPct: 14 },
        { text: 'Cafe Sales', align: AlignmentType.RIGHT, widthPct: 14 },
        { text: 'Bills', align: AlignmentType.RIGHT, widthPct: 10 },
        { text: 'Total Revenue', align: AlignmentType.RIGHT, widthPct: 18 },
      ],
      { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 16 },
    ),
    ...r.monthlyBreakdown.map((m, idx) =>
      makeStyledRow(
        [
          { text: m.label, bold: true },
          { text: fmtMoney(m.membershipRevenue), align: AlignmentType.RIGHT },
          { text: fmtMoney(m.ptRevenue), align: AlignmentType.RIGHT },
          { text: fmtMoney(m.otherRevenue), align: AlignmentType.RIGHT },
          { text: fmtMoney(m.cafeSales), align: AlignmentType.RIGHT },
          { text: String(m.collectionCount), align: AlignmentType.RIGHT },
          { text: fmtMoney(m.totalRevenue), align: AlignmentType.RIGHT, bold: true },
        ],
        { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 },
      ),
    ),
    makeStyledRow(
      [
        { text: `TOTAL (${r.monthlyBreakdown.length} Months)` },
        {
          text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.membershipRevenue, 0)),
          align: AlignmentType.RIGHT,
        },
        {
          text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.ptRevenue, 0)),
          align: AlignmentType.RIGHT,
        },
        {
          text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.otherRevenue, 0)),
          align: AlignmentType.RIGHT,
        },
        {
          text: fmtMoney(r.monthlyBreakdown.reduce((a, b) => a + b.cafeSales, 0)),
          align: AlignmentType.RIGHT,
        },
        {
          text: String(r.monthlyBreakdown.reduce((a, b) => a + b.collectionCount, 0)),
          align: AlignmentType.RIGHT,
        },
        { text: fmtMoney(r.totalRevenue), align: AlignmentType.RIGHT },
      ],
      { fill: 'E2E8F0', bold: true, fontSize: 15 },
    ),
  ];

  const ledgerChildren: (Paragraph | Table)[] = [];
  if (r.ledgerRows && r.ledgerRows.length > 0) {
    const ledgerRows: TableRow[] = [
      makeStyledRow(
        [
          { text: 'Date', widthPct: 12 },
          { text: 'Invoice / Order #', widthPct: 17 },
          { text: 'Member ID', widthPct: 12 },
          { text: 'Member Name', widthPct: 20 },
          { text: 'Plan / Category', widthPct: 16 },
          { text: 'Method', widthPct: 10 },
          { text: 'Amount', align: AlignmentType.RIGHT, widthPct: 13 },
        ],
        { isHeader: true, fill: '0F172A', defaultColor: 'FFFFFF', fontSize: 15 },
      ),
      ...r.ledgerRows.map((tx, idx) =>
        makeStyledRow(
          [
            { text: fmtDate(tx.date) },
            { text: tx.number },
            { text: tx.memberCode },
            { text: tx.memberName },
            { text: tx.category },
            { text: tx.paymentMethod },
            { text: fmtMoney(tx.amount), align: AlignmentType.RIGHT },
          ],
          { fill: idx % 2 === 1 ? 'F8FAFC' : undefined, fontSize: 15 },
        ),
      ),
    ];

    ledgerChildren.push(
      ...makeDocSectionTitle('SECTION 3: ITEMIZED COLLECTIONS REGISTER'),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: ledgerRows,
      }),
    );
  }

  const doc = new Document({
    ...buildDocHeaderFooter(r.company.name, 'Sales & Revenue Sheet'),
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 550, bottom: 550, left: 600, right: 600 },
          },
        },
        children: [
          ...buildLetterheadParagraphs(
            r.company,
            'SALES & REVENUE STATEMENT SHEET',
            periodStr,
          ),
          ...makeDocSectionTitle('SECTION 1: REVENUE OVERVIEW'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: overviewRows,
          }),
          ...makeDocSectionTitle('SECTION 2: MONTH-BY-MONTH REVENUE BREAKDOWN'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: monthlyRows,
          }),
          ...ledgerChildren,
        ],
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}

/**
 * Generates an old-site-style + full CA Auditor Landscape PDF with
 * company letterhead, P&L & GST summary, B2B/B2C breakdown, month-by-month
 * tax summary, complete itemized invoice ledger (with TOTALS row),
 * cafeteria ledger, and expense schedule.
 */
export function buildAuditorPdfBuffer(r: AuditorReportData): Promise<Buffer> {
  const s = r.summary;
  const fonts = resolveDejaVuFonts();
  const hasUnicodeFont = Boolean(fonts.regular && fonts.bold);

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 30, layout: 'landscape', size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      if (fonts.regular && fonts.bold) {
        doc.registerFont('Regular', fonts.regular);
        doc.registerFont('Bold', fonts.bold);
      }

      const setFont = (bold = false) =>
        doc.font(
          bold
            ? hasUnicodeFont
              ? 'Bold'
              : 'Helvetica-Bold'
            : hasUnicodeFont
              ? 'Regular'
              : 'Helvetica',
        );

      const m = (val: unknown) => fmtMoney(val, hasUnicodeFont);

      const titleText =
        r.period.purpose === 'GST'
          ? 'CA AUDITOR STATEMENT — MONTHLY GST REPORT'
          : r.period.purpose === 'IT'
            ? 'CA AUDITOR STATEMENT — YEARLY INCOME TAX (IT) AUDIT'
            : 'CA AUDITOR & DETAILED REVENUE REPORT';

      setFont(true).fontSize(16).fillColor('#DC2626').text(r.company.name, { align: 'center' });
      setFont(false)
        .fontSize(8.5)
        .fillColor('#475569')
        .text(
          `${r.company.address}   |   ${r.company.phone}   |   GSTIN: ${r.company.gstin}`,
          { align: 'center' },
        );
      doc.moveDown(0.3);
      setFont(true).fontSize(13).fillColor('#0F172A').text(titleText, { align: 'center' });
      setFont(false)
        .fontSize(8.5)
        .fillColor('#475569')
        .text(
          `Period: ${r.period.label} (${fmtDate(r.period.startDate)} to ${fmtDate(r.period.endDate)})   |   Generated on: ${fmtDate(new Date())}`,
          { align: 'center' },
        );
      doc.moveDown(0.7);

      // Executive P&L & GST Summary Box
      setFont(true).fontSize(10).fillColor('#0F172A').text('1. Executive P&L, Collections & GST Summary');
      doc.moveDown(0.25);
      setFont(false).fontSize(8.5).fillColor('#334155');
      doc.text(
        `Membership Taxable: ${m(s.membershipTaxable)}   |   Cafe Taxable: ${m(s.cafeTaxable)}   |   Total Taxable Revenue: ${m(s.totalTaxableRevenue)}`,
      );
      doc.text(
        `Output CGST: ${m(s.totalCgst)}   |   Output SGST: ${m(s.totalSgst)}   |   Total Output GST: ${m(s.totalGstLiability)}   |   Gross Invoiced: ${m(s.totalGrossInvoiced)}`,
      );
      doc.text(
        `Actual Collected: ${m(s.totalCollected)}   |   Pending/Due: ${m(s.totalReceivable)}   |   Operating Expenses: ${m(s.operatingExpenses)}   |   Payroll: ${m(s.payrollExpense)}   |   Net Profit (Ex-GST): ${m(s.netAccrualProfit)}`,
      );
      doc.moveDown(0.45);

      doc.text(
        `GSTR-1 Supplies — B2B (With GSTIN): ${r.gstBreakdown.b2b.count} bills, Taxable ${m(r.gstBreakdown.b2b.taxable)}, GST ${m(r.gstBreakdown.b2b.cgst + r.gstBreakdown.b2b.sgst)}   |   B2C: ${r.gstBreakdown.b2c.count} bills, Taxable ${m(r.gstBreakdown.b2c.taxable)}, GST ${m(r.gstBreakdown.b2c.cgst + r.gstBreakdown.b2c.sgst)}`,
      );
      if (r.paymentModes.length > 0) {
        doc.text(
          `Payment Modes — ${r.paymentModes.map((pm) => `${pm.mode}: ${pm.count} txns (${m(pm.amount)})`).join('   |   ')}`,
        );
      }
      doc.moveDown(0.7);

      // Detailed Invoice Table (Matches Old-Site Columns + GST split + TOTALS row)
      setFont(true).fontSize(10).fillColor('#0F172A').text('2. Detailed Invoice & GST Ledger');
      doc.moveDown(0.25);

      const drawInvoiceHeader = (yPos: number) => {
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
    } catch (err) {
      reject(err);
    }
  });
}
