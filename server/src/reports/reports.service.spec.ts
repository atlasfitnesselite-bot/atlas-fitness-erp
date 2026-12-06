import { Test, TestingModule } from '@nestjs/testing';
import { ReportsService } from './reports.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ReportsService - CA Auditor GST / IT & Document Exports', () => {
  let service: ReportsService;
  let prismaMock: any;

  const mockCompany = {
    companyName: 'Atlas Fitness Elite',
    gstNumber: '36BNEPV0615C1ZA',
    address: 'Mallapur, Hyderabad',
    email: 'atlasfitnesselite@gmail.com',
    companyContact: '+91 99882 29441',
  };

  const mockInvoices = [
    // New-style B2B invoice with 10% discount on 10000 -> taxable 9000, 5% GST = 450 (225 + 225), total 9450
    {
      id: 'inv-1',
      invoiceNumber: 'INV-2026-0001',
      amount: 10000,
      discount: 10,
      discountType: 'PERCENTAGE',
      gstRate: 5,
      gstAmount: 450,
      cgst: 225,
      sgst: 225,
      lateFee: 0,
      totalAmount: 9450,
      paidAmount: 9450,
      status: 'PAID',
      paymentMethod: 'UPI',
      memberGstNumber: '36ABCDE1234F1Z5',
      memberPanNumber: 'ABCDE1234F',
      createdAt: new Date('2026-11-05T10:00:00Z'),
      paidDate: new Date('2026-11-05T10:05:00Z'),
      member: {
        memberId: 'AF-001',
        firstName: 'Ravi',
        lastName: 'Kumar',
        mobile: '9876543210',
      },
      plan: { name: '12 Months Transformation' },
      subscription: null,
    },
    // Legacy synced B2C invoice where `amount` (4000) is already net of 1000 discount, and only gstAmount (200) is stored (cgst=0, sgst=0), PAID with paidAmount=0
    {
      id: 'inv-2',
      invoiceNumber: 'INV-2026-0002',
      amount: 4000,
      discount: 1000,
      discountType: 'AMOUNT',
      gstRate: 5,
      gstAmount: 200,
      cgst: 0,
      sgst: 0,
      lateFee: 0,
      totalAmount: 4200,
      paidAmount: 0,
      status: 'PAID',
      paymentMethod: 'CASH',
      memberGstNumber: null,
      createdAt: new Date('2026-11-15T12:00:00Z'),
      paidDate: new Date('2026-11-15T12:00:00Z'),
      member: {
        memberId: 'AFE-002',
        firstName: 'Sita',
        lastName: '-',
        mobile: '9988776655',
      },
      plan: { name: '3 Months Plan' },
      subscription: null,
    },
    // Personal Training invoice (0% tax) — MUST be excluded from CA Auditor GST/IT reports
    {
      id: 'inv-pt-1',
      invoiceNumber: 'INV-2026-0099',
      amount: 15000,
      discount: 0,
      discountType: 'AMOUNT',
      gstRate: 0,
      gstAmount: 0,
      cgst: 0,
      sgst: 0,
      lateFee: 0,
      totalAmount: 15000,
      paidAmount: 15000,
      status: 'PAID',
      paymentMethod: 'UPI',
      memberGstNumber: null,
      notes: 'Personal Training: Gold PT (Trainer)',
      createdAt: new Date('2026-11-18T12:00:00Z'),
      paidDate: new Date('2026-11-18T12:00:00Z'),
      member: {
        memberId: 'AFE-009',
        firstName: 'Kiran',
        lastName: 'Rao',
        mobile: '9111222333',
      },
      plan: null,
      subscription: null,
    },
  ];

  const mockCafeOrders = [
    {
      id: 'cafe-1',
      orderNumber: 'ORD-001',
      customerName: 'Ravi Kumar',
      subtotal: 500,
      discount: 0,
      cgst: 12.5,
      sgst: 12.5,
      totalAmount: 525,
      paidAmount: 525,
      paymentStatus: 'PAID',
      status: 'COMPLETED',
      paymentMethod: 'UPI',
      createdAt: new Date('2026-11-10T09:00:00Z'),
      items: [],
    },
  ];

  const mockExpenses = [
    {
      id: 'exp-1',
      date: new Date('2026-11-20T00:00:00Z'),
      amount: 3000,
      description: 'Electricity Bill',
      category: { name: 'Utilities' },
    },
  ];

  const mockPayrolls = [{ id: 'pay-1', netPay: 5000, createdAt: new Date('2026-11-28T00:00:00Z') }];

  beforeEach(async () => {
    prismaMock = {
      companySettings: { findFirst: jest.fn().mockResolvedValue(mockCompany) },
      invoice: {
        findMany: jest.fn().mockResolvedValue(mockInvoices),
        aggregate: jest.fn().mockResolvedValue({ _min: { paidDate: null, createdAt: null } }),
      },
      cafeOrder: {
        findMany: jest.fn().mockResolvedValue(mockCafeOrders),
        aggregate: jest.fn().mockResolvedValue({ _min: { createdAt: null } }),
      },
      expense: {
        findMany: jest.fn().mockResolvedValue(mockExpenses),
      },
      salarySlip: {
        findMany: jest.fn().mockResolvedValue(mockPayrolls),
        aggregate: jest.fn().mockResolvedValue({ _sum: { netPay: 5000 } }),
      },
      attendance: { findMany: jest.fn().mockResolvedValue([]) },
      pTSession: { findMany: jest.fn().mockResolvedValue([]) },
      cleaningTask: { findMany: jest.fn().mockResolvedValue([]) },
      faultReport: { findMany: jest.fn().mockResolvedValue([]) },
      memberSubscription: { count: jest.fn().mockResolvedValue(2) },
      member: { count: jest.fn().mockResolvedValue(20) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('resolves Monthly GST month parameter cleanly and computes GST/legacy invoice values without double-discounting', async () => {
    const res = await service.getAuditorReport({
      timeframe: 'monthly',
      month: '2026-11',
      purpose: 'GST',
    });

    expect(res.period.timeframe).toBe('monthly');
    expect(res.period.purpose).toBe('GST');
    expect(res.period.label).toContain('Nov 2026');
    expect(new Date(res.period.startDate).getMonth()).toBe(10); // Nov = 10
    expect(new Date(res.period.startDate).getDate()).toBe(1);
    expect(new Date(res.period.endDate).getDate()).toBe(30);

    // inv-1 taxable: 9000; inv-2 legacy taxable: 4000 (not double discounted to 3000!)
    expect(res.summary.membershipBase).toBe(15000); // 10000 + (4000 + 1000)
    expect(res.summary.membershipDiscount).toBe(2000); // 1000 + 1000
    expect(res.summary.membershipTaxable).toBe(13000);
    expect(res.summary.cafeTaxable).toBe(500);
    expect(res.summary.totalTaxableRevenue).toBe(13500);

    // CGST: inv1 225 + inv2 split 100 + cafe 12.5 = 337.5
    expect(res.summary.totalCgst).toBe(337.5);
    expect(res.summary.totalSgst).toBe(337.5);
    expect(res.summary.totalGstLiability).toBe(675);

    // Collected: inv1 9450 + inv2 fallback 4200 + cafe 525 = 14175
    expect(res.summary.totalCollected).toBe(14175);
    expect(res.summary.totalReceivable).toBe(0);

    // Legacy member '-' surname cleaned up & PT invoice excluded from audit
    expect(res.invoiceLedger).toHaveLength(2);
    expect(res.invoiceLedger.some((i) => i.invoiceNumber === 'INV-2026-0099')).toBe(false);
    expect(res.invoiceLedger[1].memberName).toBe('Sita');
    expect(res.gstBreakdown.b2b.count).toBe(1);
    expect(res.gstBreakdown.b2c.count).toBe(1);
    expect(res.monthlySummary.length).toBe(1);
  });

  it('resolves Yearly IT Financial Year (Apr 1 – Mar 31)', async () => {
    const res = await service.getAuditorReport({
      timeframe: 'fy',
      fy: '2026',
      purpose: 'IT',
    });

    expect(res.period.timeframe).toBe('fy');
    expect(res.period.purpose).toBe('IT');
    expect(res.period.label).toContain('FY 2026-27');
    const start = new Date(res.period.startDate);
    const end = new Date(res.period.endDate);
    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(3); // April
    expect(start.getDate()).toBe(1);
    expect(end.getFullYear()).toBe(2027);
    expect(end.getMonth()).toBe(2); // March
    expect(end.getDate()).toBe(31);
  });

  it('exports valid Word (.docx), PDF, and complete multi-section CSV for CA Auditor', async () => {
    const docxRes = await service.exportAuditorDocx({
      timeframe: 'fy',
      fy: '2026',
      purpose: 'IT',
    });
    expect(docxRes.filename).toBe('Atlas_CA_IT_FY_2026-27.docx');
    expect(Buffer.isBuffer(docxRes.buffer)).toBe(true);
    expect(docxRes.buffer.length).toBeGreaterThan(2000);
    // ZIP/DOCX magic bytes 'PK'
    expect(docxRes.buffer.subarray(0, 2).toString()).toBe('PK');

    const pdfBuffer = await service.exportAuditorPdf({
      timeframe: 'monthly',
      month: '2026-11',
      purpose: 'GST',
    });
    expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
    expect(pdfBuffer.subarray(0, 4).toString()).toBe('%PDF');

    const csv = await service.exportAuditorCsv({
      timeframe: 'monthly',
      month: '2026-11',
      purpose: 'GST',
    });
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('SECTION A: EXECUTIVE P&L & TAX SUMMARY');
    expect(csv).toContain('SECTION D: MONTH-BY-MONTH GST & IT SUMMARY');
    expect(csv).toContain('SECTION E: ITEMIZED INVOICE LEDGER');
    expect(csv).toContain('"TOTALS"');
    expect(csv).toContain('SECTION F: CAFETERIA SALES LEDGER');
    expect(csv).toContain('SECTION G: OPERATING EXPENSES & PAYROLL SCHEDULE');
  });

  it('exports valid Word (.docx) Sales Sheet', async () => {
    const salesDocx = await service.exportSalesDocx({ range: 'ALL' });
    expect(salesDocx.filename).toMatch(/^Atlas_Sales_Report_.*\.docx$/);
    expect(Buffer.isBuffer(salesDocx.buffer)).toBe(true);
    expect(salesDocx.buffer.subarray(0, 2).toString()).toBe('PK');
  });
});
