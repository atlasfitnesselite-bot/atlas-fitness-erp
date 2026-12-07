import { PdfService } from './pdf.service';
import { formatInvoiceDate } from './atlas-branding';
import {
  calculateInvoiceTotals,
  parseCalendarDate,
  resolveEffectiveGstRate,
  resolveInvoiceDates,
} from '../common/membership-renewal.helper';

describe('PdfService - 2-Page A4 Duplex Invoice Layout & 5% GST', () => {
  it('defaults invoice totals to 5% GST (2.5% CGST + 2.5% SGST) and corrects mismatched 18% labels', () => {
    const totals = calculateInvoiceTotals({ amount: 2999 });
    expect(totals.gstRate).toBe(5);
    expect(totals.gstAmount).toBeCloseTo(149.95, 2);
    expect(totals.cgst).toBeCloseTo(74.975, 3);
    expect(totals.sgst).toBeCloseTo(74.975, 3);
    expect(totals.totalAmount).toBeCloseTo(3148.95, 2);

    // Legacy record stored as gstRate: 18 with 5% tax charged
    expect(
      resolveEffectiveGstRate({
        gstRate: 18,
        gstAmount: 149.95,
        taxableAmount: 2999,
      }),
    ).toBe(5);

    // Genuine 18% record keeps 18%
    expect(
      resolveEffectiveGstRate({
        gstRate: 18,
        gstAmount: 539.82,
        taxableAmount: 2999,
      }),
    ).toBe(18);
  });
  it('generates exactly 2 A4 pages for standard and full-detail invoices', async () => {
    const service = new PdfService();

    const fullInvoice = {
      id: 'inv-full-1',
      invoiceNumber: 'INV-2026-0999',
      createdAt: new Date('2026-12-01T09:00:00Z'),
      dueDate: new Date('2027-12-01T09:00:00Z'),
      status: 'PARTIAL',
      amount: 18000,
      discount: 10,
      discountType: 'PERCENTAGE',
      gstRate: 5,
      gstAmount: 810,
      lateFee: 250,
      totalAmount: 17260,
      paidAmount: 10000,
      paymentMethod: 'UPI',
      transactionReference: 'TXN_ATLAS_99887766',
      memberGstNumber: '36ABCDE1234F1Z5',
      memberPanNumber: 'ABCDE1234F',
      memberAddress:
        'Plot 45, Gokul Nagar Colony, Near Mallapur X Roads, Hyderabad, Telangana - 500076',
      member: {
        firstName: 'Veerababu',
        lastName: 'Chavvakula',
        memberId: 'AFE-267',
        mobile: '9848045906',
        email: 'veerababu@example.com',
      },
      plan: { name: '12 Months Transformation Elite Package', durationInMonths: 12 },
    };

    const buf = await service.generateInvoicePdf(fullInvoice, {});
    const raw = buf.toString('latin1');
    const pages = raw.match(/\/Type\s*\/Page\b(?!s)/g) || [];
    const mediaBoxes = raw.match(/\/MediaBox\s*\[\s*0\s+0\s+595\.28\s+841\.89\s*\]/g) || [];

    expect(pages.length).toBe(2);
    expect(mediaBoxes.length).toBeGreaterThanOrEqual(1);
    expect(buf.length).toBeGreaterThan(10_000);
  });

  it('computes exact 5% GST and restored planPrice for converted old net-discounted invoices', async () => {
    const service = new PdfService() as any;
    const legacyConverted = {
      id: 'inv-0002',
      invoiceNumber: 'INV-2026-0002',
      createdAt: new Date('2026-05-01T10:00:00Z'),
      dueDate: new Date('2026-06-01T10:00:00Z'),
      status: 'PAID',
      amount: 1499.5,
      discount: 50,
      discountType: 'PERCENTAGE',
      gstRate: 5,
      gstAmount: 74.98,
      cgst: 37.49,
      sgst: 37.49,
      lateFee: 0,
      totalAmount: 1574.48,
      paidAmount: 1769.41, // Simulate stale 18% paidAmount not yet cleaned up
      member: { firstName: 'Test', lastName: 'Member', memberId: 'AFE-001', mobile: '9999999999' },
      plan: { name: '1 Month', durationInMonths: 1 },
    };

    const computed = service.computeAmounts(legacyConverted);
    expect(computed.planPrice).toBeCloseTo(2999, 2);
    expect(computed.discountVal).toBeCloseTo(1499.5, 2);
    expect(computed.taxableAmount).toBeCloseTo(1499.5, 2);
    expect(computed.gstAmount).toBeCloseTo(74.98, 2);
    expect(computed.gstPercentageLabel).toBe('5%');
    expect(computed.totalAmount).toBeCloseTo(1574.48, 2);
    expect(computed.paidAmount).toBeCloseTo(1574.48, 2);
    expect(computed.balanceDue).toBeCloseTo(0, 2);

    const partialComputed = service.computeAmounts({
      ...legacyConverted,
      status: 'PARTIAL',
      paidAmount: 800,
    });
    expect(partialComputed.paidAmount).toBeCloseTo(800, 2);
    expect(partialComputed.balanceDue).toBeCloseTo(774.48, 2);

    const pdfBuf = await service.generateInvoicePdf(legacyConverted, {});
    expect(pdfBuf.length).toBeGreaterThan(10_000);
  });

  it('resolves consistent IST calendar dates for PDFs and emails even across UTC midnight', () => {
    // 2026-12-06T18:30:00.000Z is 2026-12-07 00:00:00 IST
    const istMidnightCreated = new Date('2026-12-06T18:30:00.000Z');
    const parsed = parseCalendarDate('2027-03-07');
    expect(parsed?.toISOString()).toBe('2027-03-07T12:00:00.000Z');
    expect(formatInvoiceDate(istMidnightCreated)).toContain('07 Dec 2026');

    const dates = resolveInvoiceDates({
      status: 'PAID',
      createdAt: istMidnightCreated,
      dueDate: new Date('2026-12-07T00:00:00.000Z'), // stale creation-day dueDate
      plan: { name: '3 Months', durationInMonths: 3 },
      subscription: {
        startDate: new Date('2026-12-07T05:00:00.000Z'),
        endDate: new Date('2027-03-07T05:00:00.000Z'),
      },
    });
    expect(formatInvoiceDate(dates.invoiceDate)).toContain('07 Dec 2026');
    expect(formatInvoiceDate(dates.periodStart)).toContain('07 Dec 2026');
    expect(formatInvoiceDate(dates.periodEnd)).toContain('07 Mar 2027');
    expect(formatInvoiceDate(dates.validUpto)).toContain('07 Mar 2027');
  });
});
