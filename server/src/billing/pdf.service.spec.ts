import { PdfService } from './pdf.service';
import {
  calculateInvoiceTotals,
  resolveEffectiveGstRate,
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
});
